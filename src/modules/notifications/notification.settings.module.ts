import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { NotificationSettings } from './entities/notification.settings.entity';
import { Notification } from './entities/notification.entity';

import { NotificationSettingsService } from './notification.settings.service';
import { NotificationSettingsResolver } from './notification.settings.resolver';
import { NotificationService } from './notification.service';
import { NotificationResolver } from './notification.resolver';

import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([NotificationSettings, Notification]),
  ],
  providers: [
    NotificationSettingsService,
    NotificationSettingsResolver,
    NotificationService,
    NotificationResolver,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [NotificationSettingsService, NotificationService],
})
export class NotificationSettingsModule {}