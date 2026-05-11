import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { LiveSession, LiveSessionStatus } from './entities/live-session.entity';

import {
  CreateLiveSessionInput,
  UpdateLiveSessionInput,
  AddSessionLinkInput,
  LiveSessionPaginationInput,
  PaginatedLiveSessionsResponse,
  LiveSessionsPageResponse,
  StreamKeyResponse,
} from './dto/live-session.dto';

import { User, UserRole } from '../users/entities/user.entity';
import { IvsService } from '../../infrastructure/ivs/ivs.service';
import { S3Service } from '../../infrastructure/s3/s3.service';
import { LiveSessionMail } from '../../infrastructure/mail/templates/live-session.mail';
import { NotificationService } from '../notifications/notification.service';
import { NotificationType } from '../notifications/entities/notification.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';
import { LiveSessionResource, ResourceType } from './entities/live-session-resource.entity';
import { LiveSessionAttendee } from './entities/live-session-attendee.entity';
import { LiveSessionGateway } from '../chat/live-session.gateway';

@Injectable()
export class LiveSessionsService {
  constructor(
    @InjectRepository(LiveSession)
    private sessionRepo: Repository<LiveSession>,

    @InjectRepository(LiveSessionAttendee)
    private attendeeRepo: Repository<LiveSessionAttendee>,

    @InjectRepository(LiveSessionResource)
    private resourceRepo: Repository<LiveSessionResource>,

    private ivsService: IvsService,
    private s3Service: S3Service,
    private liveSessionMail: LiveSessionMail,
    private notificationService: NotificationService,
    private chatGateway: LiveSessionGateway,
  ) {}

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  private async findSessionOrFail(id: string): Promise<LiveSession> {
    const session = await this.sessionRepo.findOne({ where: { id } });
    if (!session) throw new NotFoundException('Live session not found');
    return session;
  }

  private assertIsHost(session: LiveSession, userId: string): void {
    if (session.hostId !== userId) {
      throw new ForbiddenException('Only the session host can do this');
    }
  }

  // ─── Queries ──────────────────────────────────────────────────────────────────

  async getLiveSessionsPage(
    upcomingInput: LiveSessionPaginationInput,
    recordingsInput: LiveSessionPaginationInput,
  ): Promise<LiveSessionsPageResponse> {
    const [liveNow, upcoming, recordings] = await Promise.all([
      this.getLiveNow(),
      this.getUpcoming(upcomingInput),
      this.getPastRecordings(recordingsInput),
    ]);

    return { liveNow, upcoming, recordings };
  }

  async getLiveNow(): Promise<LiveSession[]> {
    return this.sessionRepo.find({
      where: { status: LiveSessionStatus.LIVE },
      relations: ['host', 'host.profile'],
      order: { startedAt: 'DESC' },
      take: 6,
    });
  }

  async getUpcoming(input: LiveSessionPaginationInput): Promise<PaginatedLiveSessionsResponse> {
    const { page, limit } = input;
    const skip = (page - 1) * limit;
    const now = new Date();

    const [sessions, total] = await this.sessionRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.host', 'host')
      .leftJoinAndSelect('host.profile', 'profile')
      .where('s.status = :status', { status: LiveSessionStatus.SCHEDULED })
      .andWhere('s.scheduledAt > :now', { now })
      .orderBy('s.scheduledAt', 'ASC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      sessions,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
    };
  }

  /**
   * Past recordings, optionally constrained to the last N days
   * (image 1 dropdown: "Last 7 days" / "Last 30 days" / All time).
   */
  async getPastRecordings(input: LiveSessionPaginationInput): Promise<PaginatedLiveSessionsResponse> {
    const { page, limit, daysAgo } = input;
    const skip = (page - 1) * limit;

    const qb = this.sessionRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.host', 'host')
      .leftJoinAndSelect('host.profile', 'profile')
      .where('s.status = :status', { status: LiveSessionStatus.ENDED });

    if (daysAgo && daysAgo > 0) {
      const since = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
      qb.andWhere('s.endedAt >= :since', { since });
    }

    const [sessions, total] = await qb
      .orderBy('s.endedAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      sessions,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
    };
  }

  async getSessionById(id: string): Promise<LiveSession> {
    return this.findSessionOrFail(id);
  }

  async getAllUpcomingSessions(
    input: LiveSessionPaginationInput,
  ): Promise<PaginatedLiveSessionsResponse> {
    return this.getUpcoming(input);
  }

  async getMyRegistrations(userId: string): Promise<LiveSession[]> {
    const attendees = await this.attendeeRepo.find({
      where: { userId },
      relations: ['session', 'session.host', 'session.host.profile'],
    });
    return attendees.map((a) => a.session);
  }

  async isRegistered(sessionId: string, userId: string): Promise<boolean> {
    const attendee = await this.attendeeRepo.findOne({
      where: { sessionId, userId },
    });
    return !!attendee;
  }

  async getMyCreatedSessions(
    hostId: string,
    input: LiveSessionPaginationInput,
  ): Promise<PaginatedLiveSessionsResponse> {
    const { page, limit } = input;
    const skip = (page - 1) * limit;

    const [sessions, total] = await this.sessionRepo.findAndCount({
      where: { hostId },
      order: { scheduledAt: 'DESC' },
      skip,
      take: limit,
    });

    return {
      sessions,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
    };
  }

  // ─── Creator Mutations ────────────────────────────────────────────────────────

  async createSession(
    input: CreateLiveSessionInput,
    host: User,
  ): Promise<LiveSession> {
    if (host.role !== UserRole.CREATOR && host.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only creators can host live sessions');
    }

    const scheduledAt = new Date(input.scheduledAt);
    if (scheduledAt <= new Date()) {
      throw new BadRequestException('Scheduled time must be in the future');
    }

    const {
      liveStreamId,
      streamKey,
      streamKeyArn,
      ingestEndpoint,
      playbackUrl,
    } = await this.ivsService.createLiveStream(input.title);

    const session = this.sessionRepo.create({
      title: input.title,
      description: input.description,
      scheduledAt,
      host,
      hostId: host.id,
      ivsChannelArn:   liveStreamId,
      ivsStreamKey:    streamKey,
      ivsStreamKeyArn: streamKeyArn,
      ivsIngestEndpoint: ingestEndpoint,
      ivsPlaybackUrl:  playbackUrl,
      status: LiveSessionStatus.SCHEDULED,
    });

    return this.sessionRepo.save(session);
  }

  async getStreamKey(sessionId: string, userId: string): Promise<StreamKeyResponse> {
    const session = await this.findSessionOrFail(sessionId);
    this.assertIsHost(session, userId);

    if (!session.ivsStreamKey) {
      throw new BadRequestException('No stream key found for this session');
    }

    return {
      streamKey:     session.ivsStreamKey,
      ingestEndpoint: session.ivsIngestEndpoint,
      sessionId:     session.id,
    };
  }

  async updateSession(
    input: UpdateLiveSessionInput,
    userId: string,
  ): Promise<LiveSession> {
    const session = await this.findSessionOrFail(input.id);
    this.assertIsHost(session, userId);

    if (input.title !== undefined) session.title = input.title;
    if (input.description !== undefined) session.description = input.description;
    if (input.scheduledAt !== undefined) {
      const newDate = new Date(input.scheduledAt);
      if (newDate <= new Date()) {
        throw new BadRequestException('Scheduled time must be in the future');
      }
      session.scheduledAt = newDate;
    }

    return this.sessionRepo.save(session);
  }

  async goLive(sessionId: string, userId: string): Promise<LiveSession> {
    const session = await this.findSessionOrFail(sessionId);
    this.assertIsHost(session, userId);

    if (session.status !== LiveSessionStatus.SCHEDULED) {
      throw new BadRequestException('Session is not in scheduled state');
    }

    session.status = LiveSessionStatus.LIVE;
    session.startedAt = new Date();
    const saved = await this.sessionRepo.save(session);

    // Email all registered attendees that the session is live.
    // Failures are swallowed so a Resend hiccup doesn't block goLive.
    const attendees = await this.attendeeRepo.find({
      where: { sessionId },
      relations: ['user', 'user.profile'],
    });

    const sessionUrl = `${process.env.FRONTEND_URL}/live-sessions/${sessionId}`;
    for (const attendee of attendees) {
      this.liveSessionMail
        .sendGoLive(
          attendee.user.email,
          attendee.user.profile?.firstName || '',
          session.title,
          sessionUrl,
        )
        .catch(() => null);

      this.notificationService
        .create(
          attendee.userId,
          NotificationType.SESSION_START,
          "We're live!",
          `"${session.title}" is now live. Join now.`,
          { sessionId: session.id },
        )
        .catch(() => null);
    }

    return saved;
  }

  async endSession(sessionId: string, userId: string): Promise<LiveSession> {
    const session = await this.findSessionOrFail(sessionId);
    this.assertIsHost(session, userId);

    if (session.status !== LiveSessionStatus.LIVE) {
      throw new BadRequestException('Session is not currently live');
    }

    if (session.ivsChannelArn) {
      await this.ivsService.endLiveStream(session.ivsChannelArn);
    }

    session.status = LiveSessionStatus.ENDED;
    session.endedAt = new Date();
    return this.sessionRepo.save(session);
  }

  async cancelSession(sessionId: string, userId: string): Promise<MessageResponse> {
    const session = await this.findSessionOrFail(sessionId);
    this.assertIsHost(session, userId);

    if (session.status === LiveSessionStatus.LIVE) {
      throw new BadRequestException(
        'Cannot cancel a session that is currently live. End it first.',
      );
    }

    if (session.status === LiveSessionStatus.CANCELLED) {
      throw new ConflictException('Session is already cancelled');
    }

    if (session.ivsChannelArn) {
      await this.ivsService.deleteLiveStream(session.ivsChannelArn);
    }

    session.status = LiveSessionStatus.CANCELLED;
    await this.sessionRepo.save(session);

    return { success: true, message: 'Session cancelled successfully' };
  }

  // ─── Attendee Mutations ───────────────────────────────────────────────────────

  async registerForSession(sessionId: string, user: User): Promise<MessageResponse> {
    const session = await this.findSessionOrFail(sessionId);

    if (session.status === LiveSessionStatus.CANCELLED) {
      throw new BadRequestException('This session has been cancelled');
    }

    if (session.status === LiveSessionStatus.ENDED) {
      throw new BadRequestException('This session has already ended');
    }

    const existing = await this.attendeeRepo.findOne({
      where: { sessionId, userId: user.id },
    });

    if (existing) {
      throw new ConflictException('You are already registered for this session');
    }

    await this.attendeeRepo.save(
      this.attendeeRepo.create({
        session,
        sessionId,
        user,
        userId: user.id,
      }),
    );

    // NOTE: The "session about to start" email (image 3) is NOT sent here.
    // It belongs on a BullMQ delayed job firing at scheduledAt - 10min, fanning
    // out to all attendees registered at that point. The "we're live now"
    // email (image 2) still fires from goLive(). See queue plan.

    return { success: true, message: 'You are registered for this session' };
  }

  async unregisterFromSession(sessionId: string, userId: string): Promise<MessageResponse> {
    const attendee = await this.attendeeRepo.findOne({
      where: { sessionId, userId },
    });

    if (!attendee) {
      throw new NotFoundException('You are not registered for this session');
    }

    await this.attendeeRepo.remove(attendee);

    return { success: true, message: 'You have unregistered from this session' };
  }

  // ─── Resources ────────────────────────────────────────────────────────────────

  async addSessionLink(
    input: AddSessionLinkInput,
    userId: string,
  ): Promise<LiveSessionResource> {
    const session = await this.findSessionOrFail(input.sessionId);
    this.assertIsHost(session, userId);

    if (session.status !== LiveSessionStatus.LIVE) {
      throw new BadRequestException(
        'You can only share resources during a live session',
      );
    }

    const resource = await this.resourceRepo.save(
      this.resourceRepo.create({
        title: input.title,
        url: input.url,
        type: ResourceType.LINK,
        session,
        sessionId: session.id,
      }),
    );

    // Push a SYSTEM message into the live chat so attendees see
    // "📎 Host shared: <title>" in real time. Ephemeral by design —
    // the resource itself is persisted in the resources panel.
    this.chatGateway.broadcastResourceShared(
      session.id,
      resource.title,
      resource.url,
    );

    return resource;
  }

  async removeResource(resourceId: string, userId: string): Promise<MessageResponse> {
    const resource = await this.resourceRepo.findOne({
      where: { id: resourceId },
      relations: ['session'],
    });

    if (!resource) throw new NotFoundException('Resource not found');
    this.assertIsHost(resource.session, userId);

    // If it's a file, also remove from S3.
    if (resource.type === ResourceType.FILE && resource.publicId) {
      await this.s3Service
        .deleteFile(resource.publicId, 'raw')
        .catch(() => null);
    }

    await this.resourceRepo.remove(resource);
    return { success: true, message: 'Resource removed' };
  }

  // ─── Thumbnail Upload ─────────────────────────────────────────────────────────

  async uploadThumbnail(
    sessionId: string,
    file: Express.Multer.File,
    userId: string,
  ): Promise<LiveSession> {
    const session = await this.findSessionOrFail(sessionId);
    this.assertIsHost(session, userId);

    if (session.thumbnailPublicId) {
      await this.s3Service.deleteFile(session.thumbnailPublicId, 'image').catch(() => null);
    }

    const result = await this.s3Service.uploadCourseThumbnail(file);
    session.thumbnailUrl = result.secure_url;
    session.thumbnailPublicId = result.public_id;
    return this.sessionRepo.save(session);
  }

  // ─── File Resource Upload ─────────────────────────────────────────────────────

  async uploadSessionFile(
    sessionId: string,
    file: Express.Multer.File,
    title: string,
    userId: string,
  ): Promise<LiveSessionResource> {
    const session = await this.findSessionOrFail(sessionId);
    this.assertIsHost(session, userId);

    const result = await this.s3Service.uploadResource(file);

    const resource = await this.resourceRepo.save(
      this.resourceRepo.create({
        title,
        url: result.secure_url,
        type: ResourceType.FILE,
        publicId: result.public_id,
        fileSize: file.size,
        session,
        sessionId: session.id,
      }),
    );

    // Same broadcast contract as link sharing — only fires while live,
    // because uploadSessionFile is gated by host auth in the controller
    // and resources are surfaced live.
    if (session.status === LiveSessionStatus.LIVE) {
      this.chatGateway.broadcastResourceShared(
        session.id,
        resource.title,
        resource.url,
      );
    }

    return resource;
  }

  // ─── Called by webhook handler ────────────────────────────────────────────────

  async setRecordingUrl(channelArn: string, recordingUrl: string): Promise<void> {
    const session = await this.sessionRepo.findOne({
      where: { ivsChannelArn: channelArn },
    });

    if (!session) return;

    session.recordingUrl = recordingUrl;
    if (session.status !== LiveSessionStatus.ENDED) {
      session.status = LiveSessionStatus.ENDED;
      session.endedAt = new Date();
    }

    await this.sessionRepo.save(session);
  }
}