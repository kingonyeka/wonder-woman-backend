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
import { Logger, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { ChatMessage, ChatMessageType } from './entities/chat-message.entity';
import { User } from '../users/entities/user.entity';

interface AuthSocket extends Socket {
  user?: User;
}

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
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

  async handleConnection(client: AuthSocket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token, {
        secret: this.config.get<string>('JWT_SECRET'),
      });

      const user = await this.userRepo.findOne({ where: { id: payload.sub } });
      if (!user) { client.disconnect(); return; }

      client.user = user;
      this.logger.log(`Client connected: ${user.id}`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthSocket) {
    this.logger.log(`Client disconnected: ${client.user?.id ?? client.id}`);
  }

  // ─── Events ───────────────────────────────────────────────────────────────────

  /** Client joins a session room */
  @SubscribeMessage('joinSession')
  async handleJoinSession(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { sessionId: string },
  ) {
    if (!client.user) return;

    await client.join(`session:${data.sessionId}`);

    // Deliver last 50 messages on join
    const history = await this.messageRepo.find({
      where: { sessionId: data.sessionId },
      order: { createdAt: 'DESC' },
      take: 50,
    });

    client.emit('chatHistory', history.reverse());
    this.logger.log(`${client.user.id} joined session:${data.sessionId}`);
  }

  /** Client leaves a session room */
  @SubscribeMessage('leaveSession')
  async handleLeaveSession(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { sessionId: string },
  ) {
    await client.leave(`session:${data.sessionId}`);
  }

  /** Client sends a text message */
  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { sessionId: string; body: string },
  ) {
    if (!client.user || !data.body?.trim()) return;

    const message = await this.messageRepo.save(
      this.messageRepo.create({
        sessionId: data.sessionId,
        userId: client.user.id,
        user: client.user,
        body: data.body.trim().substring(0, 500), // 500 char limit
        type: ChatMessageType.TEXT,
      }),
    );

    this.server.to(`session:${data.sessionId}`).emit('newMessage', message);
  }

  /** Client sends an emoji reaction — 🔥 ❤️ 👏 🙌 💯 😮 */
  @SubscribeMessage('sendReaction')
  async handleSendReaction(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { sessionId: string; emoji: string },
  ) {
    if (!client.user) return;

    const allowedEmojis = ['🔥', '❤️', '👏', '🙌', '💯', '😮'];
    if (!allowedEmojis.includes(data.emoji)) return;

    const message = await this.messageRepo.save(
      this.messageRepo.create({
        sessionId: data.sessionId,
        userId: client.user.id,
        user: client.user,
        body: data.emoji,
        type: ChatMessageType.REACTION,
      }),
    );

    this.server.to(`session:${data.sessionId}`).emit('newReaction', {
      userId: client.user.id,
      userName: client.user.profile?.firstName,
      emoji: data.emoji,
      messageId: message.id,
    });
  }

  /** Host shared a resource — broadcasts system message */
  broadcastResourceShared(sessionId: string, resourceTitle: string, resourceUrl: string) {
    this.server.to(`session:${sessionId}`).emit('newMessage', {
      type: ChatMessageType.SYSTEM,
      body: `📎 Host shared: ${resourceTitle}`,
      url: resourceUrl,
      createdAt: new Date(),
    });
  }
}
