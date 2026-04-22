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
import { Server, Socket } from 'socket.io';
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
  @WebSocketServer()
  server!: Server;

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
    this.logger.log('Live chat WebSocket gateway initialised');
  }

  // ─── Connection lifecycle ─────────────────────────────────────────────────────

  async handleConnection(client: AuthSocket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        this.logger.warn(`Socket ${client.id} connected without a token`);
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify<SocketTokenPayload>(token, {
        secret: this.config.get<string>('JWT_SECRET'),
      });

      // Only accept tokens minted by /auth/socket-token — a regular access
      // token (type: undefined) must not be reusable here.
      if (payload.type !== 'socket') {
        this.logger.warn(`Socket ${client.id} rejected: wrong token type`);
        client.disconnect();
        return;
      }

      const user = await this.userRepo.findOne({
        where: { id: payload.sub },
      });

      if (!user || !user.isActive) {
        client.disconnect();
        return;
      }

      // Invalidate sockets whose underlying session was revoked (logout-all-devices).
      if (user.tokenVersion !== payload.tokenVersion) {
        this.logger.warn(`Socket ${client.id} rejected: tokenVersion mismatch`);
        client.disconnect();
        return;
      }

      client.user = user;

      // Broadcast viewer count for every session this socket was in, just
      // before Socket.IO removes it from those rooms on disconnect.
      client.on('disconnecting', () => {
        for (const room of client.rooms) {
          if (room.startsWith('session:')) {
            // Size currently includes this socket; after disconnect it won't,
            // so broadcast the post-leave count.
            const currentSize =
              this.server.of('/chat').adapter.rooms.get(room)?.size ?? 1;
            const afterLeave = Math.max(0, currentSize - 1);
            this.server.of('/chat').to(room).emit('viewerCount', afterLeave);
          }
        }
      });

      this.logger.log(`Client connected: ${user.id} (${client.id})`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown';
      this.logger.warn(`Socket ${client.id} auth failed: ${message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthSocket) {
    this.logger.log(`Client disconnected: ${client.user?.id ?? client.id}`);
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  private broadcastViewerCount(sessionId: string) {
    const room = `session:${sessionId}`;
    const count = this.server.of('/chat').adapter.rooms.get(room)?.size ?? 0;
    this.server.of('/chat').to(room).emit('viewerCount', count);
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

    const message = await this.messageRepo.save(
      this.messageRepo.create({
        sessionId: data.sessionId,
        userId: client.user.id,
        user: client.user,
        body: data.body.trim().substring(0, 500),
        type: ChatMessageType.TEXT,
      }),
    );

    this.server
      .of('/chat')
      .to(`session:${data.sessionId}`)
      .emit('newMessage', message);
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

    this.server
      .of('/chat')
      .to(`session:${data.sessionId}`)
      .emit('newReaction', {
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
    this.server
      .of('/chat')
      .to(`session:${sessionId}`)
      .emit('newMessage', {
        type: ChatMessageType.SYSTEM,
        body: `📎 Host shared: ${resourceTitle}`,
        url: resourceUrl,
        createdAt: new Date(),
      });
  }
}