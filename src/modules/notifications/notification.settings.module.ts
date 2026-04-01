import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';


import { NotificationSettings } from './entities/notification.settings.entity';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { NotificationSettingsResolver } from './notification.settings.resolver';
import { NotificationSettingsService } from './notification.settings.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([NotificationSettings]),
  ],
  providers: [
    NotificationSettingsService,
    NotificationSettingsResolver,
    JwtAuthGuard,  
    RolesGuard,
  ],
  exports: [NotificationSettingsService],
})
export class NotificationSettingsModule {}