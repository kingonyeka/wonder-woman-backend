import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Namespace, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { ChatMessage, ChatMessageType } from './entities/chat-message.entity';
import { User } from '../users/entities/user.entity';

interface AuthSocket extends Socket {
  user?: User;
}

interface SocketTokenPayload {
  sub: string;
  email: string;
  role: string;
  tokenVersion: number;
  type: string;
  iat?: number;
  exp?: number;
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/chat',
})
export class LiveSessionGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  // When a namespace is set on @WebSocketGateway, NestJS injects the
  // Namespace — NOT the root Server. So `.of()` does NOT exist here.
  // Use `this.server.to(room).emit(...)` directly; it's already scoped.
  @WebSocketServer()
  server!: Namespace;

  private readonly logger = new Logger(LiveSessionGateway.name);

  constructor(
    @InjectRepository(ChatMessage)
    private messageRepo: Repository<ChatMessage>,

    @InjectRepository(User)
    private userRepo: Repository<User>,

    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  afterInit() {
    // Auth runs as Socket.IO namespace middleware so it completes BEFORE any
    // @SubscribeMessage handler can be invoked. Doing it in handleConnection
    // caused a race: if the client emitted joinSession before the async DB
    // lookup finished, client.user was undefined and the event was dropped.
    this.server.use(async (socket: AuthSocket, next) => {
      try {
        const token =
          socket.handshake.auth?.token ||
          socket.handshake.headers?.authorization?.replace('Bearer ', '');

        if (!token) return next(new Error('Missing auth token'));

        const payload = this.jwtService.verify<SocketTokenPayload>(token, {
          secret: this.config.get<string>('JWT_SECRET'),
        });

        if (payload.type !== 'socket') {
          return next(new Error('Wrong token type'));
        }

        const user = await this.userRepo.findOne({ where: { id: payload.sub } });

        if (!user || !user.isActive) return next(new Error('User not found'));
        if (user.tokenVersion !== payload.tokenVersion) {
          return next(new Error('Token version mismatch'));
        }

        socket.user = user;
        next();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'unknown';
        this.logger.warn(`Socket auth failed: ${message}`);
        next(new Error('Unauthorized'));
      }
    });

    this.logger.log('Live chat WebSocket gateway initialised');
  }

  // ─── Connection lifecycle ─────────────────────────────────────────────────────

  handleConnection(client: AuthSocket) {
    // Middleware already authenticated — user is guaranteed to exist.
    if (!client.user) {
      client.disconnect();
      return;
    }

    // Broadcast viewer count just before this socket leaves each of its
    // rooms on disconnect (at that point it's still a member).
    client.on('disconnecting', () => {
      for (const room of client.rooms) {
        if (room.startsWith('session:')) {
          const currentSize = this.server.adapter.rooms.get(room)?.size ?? 1;
          const afterLeave = Math.max(0, currentSize - 1);
          this.server.to(room).emit('viewerCount', afterLeave);
        }
      }
    });

    this.logger.log(`Client connected: ${client.user.id} (${client.id})`);
  }

  handleDisconnect(client: AuthSocket) {
    this.logger.log(`Client disconnected: ${client.user?.id ?? client.id}`);
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  private broadcastViewerCount(sessionId: string) {
    const room = `session:${sessionId}`;
    const count = this.server.adapter.rooms.get(room)?.size ?? 0;
    this.server.to(room).emit('viewerCount', count);
  }

  // ─── Events ───────────────────────────────────────────────────────────────────

  /** Client joins a session room. Responds with the last 50 TEXT/SYSTEM
   *  messages (reactions are ephemeral and not replayed). */
  @SubscribeMessage('joinSession')
  async handleJoinSession(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { sessionId: string },
  ) {
    if (!client.user || !data?.sessionId) return;

    await client.join(`session:${data.sessionId}`);

    const history = await this.messageRepo.find({
      where: {
        sessionId: data.sessionId,
        type: In([ChatMessageType.TEXT, ChatMessageType.SYSTEM]),
      },
      order: { createdAt: 'DESC' },
      take: 50,
    });

    client.emit('chatHistory', history.reverse());
    this.broadcastViewerCount(data.sessionId);
    this.logger.log(`${client.user.id} joined session:${data.sessionId}`);
  }

  /** Client leaves a session room */
  @SubscribeMessage('leaveSession')
  async handleLeaveSession(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { sessionId: string },
  ) {
    if (!data?.sessionId) return;
    await client.leave(`session:${data.sessionId}`);
    this.broadcastViewerCount(data.sessionId);
  }

  /** Client sends a text message */
  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { sessionId: string; body: string },
  ) {
    if (!client.user || !data?.body?.trim()) return;

    // Only broadcast to sockets that have actually joined this session's room.
    // Prevents leaking messages to anyone still on the page but unsubscribed.
    const room = `session:${data.sessionId}`;
    if (!client.rooms.has(room)) {
      this.logger.warn(
        `User ${client.user.id} tried to send to ${room} without joining`,
      );
      return;
    }

    const saved = await this.messageRepo.save(
      this.messageRepo.create({
        sessionId: data.sessionId,
        userId: client.user.id,
        body: data.body.trim().substring(0, 500),
        type: ChatMessageType.TEXT,
      }),
    );

    // Re-fetch with the user relation so the emitted payload reliably
    // carries user.profile (firstName/lastName/avatar) for the frontend.
    const withUser = await this.messageRepo.findOne({
      where: { id: saved.id },
      relations: ['user', 'user.profile'],
    });

    this.server.to(room).emit('newMessage', withUser ?? saved);
  }

  /** Client sends an emoji reaction — 🔥 ❤️ 👏 🙌 💯 😮
   *  Ephemeral: broadcast only, never persisted. */
  @SubscribeMessage('sendReaction')
  async handleSendReaction(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { sessionId: string; emoji: string },
  ) {
    if (!client.user || !data?.sessionId) return;

    const allowedEmojis = ['🔥', '❤️', '👏', '🙌', '💯', '😮'];
    if (!allowedEmojis.includes(data.emoji)) return;

    this.server.to(`session:${data.sessionId}`).emit('newReaction', {
      userId: client.user.id,
      userName: client.user.profile?.firstName ?? 'Someone',
      emoji: data.emoji,
    });
  }

  /** Host shared a resource — broadcasts system message */
  broadcastResourceShared(
    sessionId: string,
    resourceTitle: string,
    resourceUrl: string,
  ) {
    this.server.to(`session:${sessionId}`).emit('newMessage', {
      type: ChatMessageType.SYSTEM,
      body: `📎 Host shared: ${resourceTitle}`,
      url: resourceUrl,
      createdAt: new Date(),
    });
  }
}