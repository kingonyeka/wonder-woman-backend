import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { NotificationSettings } from './entities/notification.settings.entity';
import { NotificationSettingsService } from './notification.settings.service';
import { NotificationSettingsResolver } from './notification.settings.resolver';


@Module({
  imports: [
    TypeOrmModule.forFeature([NotificationSettings]),
  ],
  providers: [
    NotificationSettingsService,
    NotificationSettingsResolver,
  ],
  exports: [NotificationSettingsService],
})
export class NotificationSettingsModule {}