import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { LiveSessionsService } from './live-session.service';
import { LiveSession } from './entities/live-session.entity';
import { LiveSessionResource } from './entities/live-session-resource.entity';
import {
  CreateLiveSessionInput,
  UpdateLiveSessionInput,
  AddSessionLinkInput,
  LiveSessionPaginationInput,
  PaginatedLiveSessionsResponse,
  LiveSessionsPageResponse,
  StreamKeyResponse,
} from './dto/live-session.dto';

import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, Public, Roles } from '../auth/decorators/auth.decorators';
import { User, UserRole } from '../users/entities/user.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';

@Resolver(() => LiveSession)
@UseGuards(JwtAuthGuard, RolesGuard)
export class LiveSessionsResolver {
  constructor(private readonly liveSessionsService: LiveSessionsService) {}

  // ─── Main Page Query ──────────────────────────────────────────────────────────

  /**
   * liveSessionsPage — single query that powers the entire Live Sessions
   * page (Image 1). Returns liveNow, upcoming, and recordings together
   * so the frontend makes one request instead of three.
   *
   * query {
   *   liveSessionsPage {
   *     liveNow { id title status viewerCount thumbnailUrl host { profile { firstName } } }
   *     upcoming {
   *       sessions { id title scheduledAt viewerCount host { profile { firstName } } }
   *       total totalPages hasNextPage
   *     }
   *     recordings {
   *       sessions { id title endedAt viewerCount muxPlaybackId host { profile { firstName } } }
   *       total totalPages hasNextPage
   *     }
   *   }
   * }
   */
  @Public()
  @Query(() => LiveSessionsPageResponse, { name: 'liveSessionsPage' })
  getLiveSessionsPage(
    @Args('upcomingInput', { defaultValue: {} }) upcomingInput: LiveSessionPaginationInput,
    @Args('recordingsInput', { defaultValue: {} }) recordingsInput: LiveSessionPaginationInput,
  ): Promise<LiveSessionsPageResponse> {
    return this.liveSessionsService.getLiveSessionsPage(
      upcomingInput,
      recordingsInput,
    );
  }

  /**
   * allUpcomingSessions — powers the "View all" upcoming sessions page (Image 5).
   * Full paginated grid, sorted by scheduledAt ascending.
   *
   * query {
   *   allUpcomingSessions(input: { page: 1, limit: 9 }) {
   *     sessions { id title scheduledAt viewerCount host { profile { firstName } } }
   *     total totalPages hasNextPage
   *   }
   * }
   */
  @Public()
  @Query(() => PaginatedLiveSessionsResponse, { name: 'allUpcomingSessions' })
  getAllUpcomingSessions(
    @Args('input', { defaultValue: {} }) input: LiveSessionPaginationInput,
  ): Promise<PaginatedLiveSessionsResponse> {
    return this.liveSessionsService.getAllUpcomingSessions(input);
  }

  // ─── Individual Section Queries (useful for infinite scroll / load more) ───────

  @Public()
  @Query(() => [LiveSession], { name: 'liveNow' })
  getLiveNow(): Promise<LiveSession[]> {
    return this.liveSessionsService.getLiveNow();
  }

  @Public()
  @Query(() => PaginatedLiveSessionsResponse, { name: 'upcomingSessions' })
  getUpcoming(
    @Args('input', { defaultValue: {} }) input: LiveSessionPaginationInput,
  ): Promise<PaginatedLiveSessionsResponse> {
    return this.liveSessionsService.getUpcoming(input);
  }

  @Public()
  @Query(() => PaginatedLiveSessionsResponse, { name: 'pastRecordings' })
  getPastRecordings(
    @Args('input', { defaultValue: {} }) input: LiveSessionPaginationInput,
  ): Promise<PaginatedLiveSessionsResponse> {
    return this.liveSessionsService.getPastRecordings(input);
  }

  /**
   * liveSession — single session by ID. Powers the in-session view (Image 4).
   */
  @Public()
  @Query(() => LiveSession, { name: 'liveSession' })
  getSessionById(@Args('id') id: string): Promise<LiveSession> {
    return this.liveSessionsService.getSessionById(id);
  }

  /**
   * myRegistrations — sessions the current user has joined.
   * Used to set the "registered" state on session cards.
   */
  @Query(() => [LiveSession], { name: 'myRegistrations' })
  getMyRegistrations(@CurrentUser() user: User): Promise<LiveSession[]> {
    return this.liveSessionsService.getMyRegistrations(user.id);
  }

  /**
   * isRegistered — quick boolean check for a single session.
   */
  @Query(() => Boolean, { name: 'isRegistered' })
  isRegistered(
    @Args('sessionId') sessionId: string,
    @CurrentUser() user: User,
  ): Promise<boolean> {
    return this.liveSessionsService.isRegistered(sessionId, user.id);
  }

  // ─── Creator Queries ──────────────────────────────────────────────────────────

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Query(() => PaginatedLiveSessionsResponse, { name: 'myCreatedSessions' })
  getMyCreatedSessions(
    @CurrentUser() user: User,
    @Args('input', { defaultValue: {} }) input: LiveSessionPaginationInput,
  ): Promise<PaginatedLiveSessionsResponse> {
    return this.liveSessionsService.getMyCreatedSessions(user.id, input);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Query(() => StreamKeyResponse, { name: 'streamKey' })
  getStreamKey(
    @Args('sessionId') sessionId: string,
    @CurrentUser() user: User,
  ): Promise<StreamKeyResponse> {
    return this.liveSessionsService.getStreamKey(sessionId, user.id);
  }

  // ─── Creator Mutations ────────────────────────────────────────────────────────

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => LiveSession)
  createLiveSession(
    @Args('input') input: CreateLiveSessionInput,
    @CurrentUser() user: User,
  ): Promise<LiveSession> {
    return this.liveSessionsService.createSession(input, user);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => LiveSession)
  updateLiveSession(
    @Args('input') input: UpdateLiveSessionInput,
    @CurrentUser() user: User,
  ): Promise<LiveSession> {
    return this.liveSessionsService.updateSession(input, user.id);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => LiveSession)
  goLive(
    @Args('sessionId') sessionId: string,
    @CurrentUser() user: User,
  ): Promise<LiveSession> {
    return this.liveSessionsService.goLive(sessionId, user.id);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => LiveSession)
  endLiveSession(
    @Args('sessionId') sessionId: string,
    @CurrentUser() user: User,
  ): Promise<LiveSession> {
    return this.liveSessionsService.endSession(sessionId, user.id);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  cancelLiveSession(
    @Args('sessionId') sessionId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.liveSessionsService.cancelSession(sessionId, user.id);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => LiveSessionResource)
  addSessionLink(
    @Args('input') input: AddSessionLinkInput,
    @CurrentUser() user: User,
  ): Promise<LiveSessionResource> {
    return this.liveSessionsService.addSessionLink(input, user.id);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  removeSessionResource(
    @Args('resourceId') resourceId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.liveSessionsService.removeResource(resourceId, user.id);
  }

  // ─── User Mutations ───────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse)
  registerForSession(
    @Args('sessionId') sessionId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.liveSessionsService.registerForSession(sessionId, user);
  }

  @Mutation(() => MessageResponse)
  unregisterFromSession(
    @Args('sessionId') sessionId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.liveSessionsService.unregisterFromSession(sessionId, user.id);
  }
}