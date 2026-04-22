import { Resolver, Query, Args, Int, ObjectType, Field } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { ChatMessage, ChatMessageType } from './entities/chat-message.entity';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@ObjectType()
class PaginatedChatMessages {
  @Field(() => [ChatMessage])
  messages!: ChatMessage[];

  @Field(() => Int)
  total!: number;
}

@Resolver()
@UseGuards(JwtAuthGuard, RolesGuard)
export class ChatResolver {
  constructor(
    @InjectRepository(ChatMessage)
    private messageRepo: Repository<ChatMessage>,
  ) {}

  // Reactions are ephemeral (broadcast-only since Phase 2) so they are
  // excluded from history. Existing REACTION rows from before the change
  // stay in the DB but are never returned.
  @Query(() => PaginatedChatMessages, { name: 'chatHistory' })
  async getChatHistory(
    @Args('sessionId') sessionId: string,
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 50 }) limit: number,
  ): Promise<PaginatedChatMessages> {
    const skip = (page - 1) * limit;
    const [messages, total] = await this.messageRepo.findAndCount({
      where: {
        sessionId,
        type: In([ChatMessageType.TEXT, ChatMessageType.SYSTEM]),
      },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });
    return { messages: messages.reverse(), total };
  }
}