import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../auth/decorators/auth.decorators';
import { User } from '../users/entities/user.entity';
import { NotificationSettings } from './entities/notification.settings.entity';
import { NotificationSettingsService } from './notification.settings.service';
import { UpdateNotificationSettingsInput } from './dto/notification.settings.dto';

@Resolver(() => NotificationSettings)
@UseGuards(JwtAuthGuard, RolesGuard)
export class NotificationSettingsResolver {
  constructor(
    private readonly notificationSettingsService: NotificationSettingsService,
  ) {}

  /**
   * notificationSettings — loads current toggle states when settings page opens.
   *
   * query {
   *   notificationSettings {
   *     newCourses
   *     liveSessionReminders
   *     communityMentions
   *     platformUpdates
   *     mobileAppAlerts
   *   }
   * }
   */
  @Query(() => NotificationSettings)
  async notificationSettings(
    @CurrentUser() currentUser: User,
  ): Promise<NotificationSettings> {
    return this.notificationSettingsService.getNotificationSettings(
      currentUser.id,
    );
  }

  /**
   * updateNotificationSettings — user hits Save on the settings page.
   * Send only the fields that changed — or send all five, either works.
   *
   * mutation {
   *   updateNotificationSettings(input: {
   *     newCourses: true
   *     liveSessionReminders: false
   *     communityMentions: true
   *     platformUpdates: false
   *     mobileAppAlerts: true
   *   }) {
   *     newCourses
   *     liveSessionReminders
   *     communityMentions
   *     platformUpdates
   *     mobileAppAlerts
   *   }
   * }
   */
  @Mutation(() => NotificationSettings)
  async updateNotificationSettings(
    @CurrentUser() currentUser: User,
    @Args('input') input: UpdateNotificationSettingsInput,
  ): Promise<NotificationSettings> {
    return this.notificationSettingsService.updateNotificationSettings(
      currentUser.id,
      input,
    );
  }
}