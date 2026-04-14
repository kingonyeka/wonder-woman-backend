import { Resolver, Query, Mutation, Args, Int, ObjectType, Field } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { Notification } from './entities/notification.entity';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../auth/decorators/auth.decorators';
import { User } from '../users/entities/user.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';

@ObjectType()
class PaginatedNotificationsResponse {
  @Field(() => [Notification]) notifications!: Notification[];
  @Field(() => Int) total!: number;
  @Field(() => Int) unreadCount!: number;
}

@Resolver()
@UseGuards(JwtAuthGuard, RolesGuard)
export class NotificationResolver {
  constructor(private readonly notificationService: NotificationService) {}

  @Query(() => PaginatedNotificationsResponse, { name: 'notifications' })
  getNotifications(
    @CurrentUser() user: User,
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 20 }) limit: number,
  ) {
    return this.notificationService.getNotifications(user.id, page, limit);
  }

  @Query(() => Int, { name: 'unreadCount' })
  getUnreadCount(@CurrentUser() user: User): Promise<number> {
    return this.notificationService.getUnreadCount(user.id);
  }

  @Mutation(() => MessageResponse)
  markNotificationRead(
    @Args('notificationId') notificationId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.notificationService.markRead(notificationId, user.id);
  }

  @Mutation(() => MessageResponse)
  markAllNotificationsRead(@CurrentUser() user: User): Promise<MessageResponse> {
    return this.notificationService.markAllRead(user.id);
  }
}
