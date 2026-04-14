import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from './entities/notification.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification)
    private notificationRepo: Repository<Notification>,
  ) {}

  async create(
    userId: string,
    type: NotificationType,
    title: string,
    body: string,
    metadata?: Record<string, any>,
  ): Promise<Notification> {
    return this.notificationRepo.save(
      this.notificationRepo.create({ userId, type, title, body, metadata }),
    );
  }

  async getNotifications(userId: string, page = 1, limit = 20): Promise<{
    notifications: Notification[];
    total: number;
    unreadCount: number;
  }> {
    const skip = (page - 1) * limit;
    const [notifications, total] = await this.notificationRepo.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    const unreadCount = await this.notificationRepo.count({
      where: { userId, isRead: false },
    });

    return { notifications, total, unreadCount };
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.notificationRepo.count({ where: { userId, isRead: false } });
  }

  async markRead(notificationId: string, userId: string): Promise<MessageResponse> {
    await this.notificationRepo.update(
      { id: notificationId, userId },
      { isRead: true },
    );
    return { success: true, message: 'Notification marked as read' };
  }

  async markAllRead(userId: string): Promise<MessageResponse> {
    await this.notificationRepo.update({ userId, isRead: false }, { isRead: true });
    return { success: true, message: 'All notifications marked as read' };
  }
}
