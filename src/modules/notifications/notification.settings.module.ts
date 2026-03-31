import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { NotificationSettings } from './entities/notification.settings.entity';
import { NotificationSettingsResolver } from './notification.settings.resolver';
import { NotificationSettingsService } from './notification.settings.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([NotificationSettings]),
    AuthModule,
  ],
  providers: [NotificationSettingsService, NotificationSettingsResolver],
  exports: [NotificationSettingsService], // exported so AuthService can call createDefaultSettings
})
export class NotificationSettingsModule {}