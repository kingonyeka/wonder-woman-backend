import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateNotificationSettingsInput } from './dto/notification.settings.dto';
import { NotificationSettings } from './entities/notification.settings.entity';


@Injectable()
export class NotificationSettingsService {
  constructor(
    @InjectRepository(NotificationSettings)
    private notificationSettingsRepo: Repository<NotificationSettings>,
  ) {}

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  private async findByUserOrFail(userId: string): Promise<NotificationSettings> {
    const settings = await this.notificationSettingsRepo.findOne({
      where: { user: { id: userId } },
    });

    if (!settings) {
      throw new NotFoundException('Notification settings not found');
    }

    return settings;
  }

  // ─── Queries ──────────────────────────────────────────────────────────────────

  /**
   * getNotificationSettings — returns the current toggle states for the user.
   * Called when the settings page loads to populate the UI.
   */
  async getNotificationSettings(userId: string): Promise<NotificationSettings> {
    return this.findByUserOrFail(userId);
  }

  // ─── Mutations ────────────────────────────────────────────────────────────────

  /**
   * updateNotificationSettings — user hits Save on the settings page.
   * Only updates fields that were actually passed — !== undefined check
   * ensures untouched toggles are never accidentally reset.
   */
  async updateNotificationSettings(
    userId: string,
    input: UpdateNotificationSettingsInput,
  ): Promise<NotificationSettings> {
    const settings = await this.findByUserOrFail(userId);

    if (input.newCourses !== undefined) settings.newCourses = input.newCourses;
    if (input.liveSessionReminders !== undefined) settings.liveSessionReminders = input.liveSessionReminders;
    if (input.communityMentions !== undefined) settings.communityMentions = input.communityMentions;
    if (input.platformUpdates !== undefined) settings.platformUpdates = input.platformUpdates;
    if (input.mobileAppAlerts !== undefined) settings.mobileAppAlerts = input.mobileAppAlerts;

    return this.notificationSettingsRepo.save(settings);
  }

  // ─── Internal (used by AuthService) ──────────────────────────────────────────

  /**
   * createDefaultSettings — called inside the register transaction.
   * Creates a NotificationSettings row with all defaults for a new user.
   * Never called directly from the resolver — only from AuthService.
   *
   * Takes an EntityManager so it participates in the same transaction
   * as User + UserProfile creation. If any of the three saves fail,
   * all three roll back together.
   */
  async createDefaultSettings(
    userId: string,
    manager: import('typeorm').EntityManager,
  ): Promise<NotificationSettings> {
    const settings = manager.create(NotificationSettings, {
      user: { id: userId },
    });

    return manager.save(NotificationSettings, settings);
  }
}