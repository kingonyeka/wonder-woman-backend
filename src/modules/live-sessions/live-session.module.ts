import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { LiveSession } from './entities/live-session.entity';
import { LiveSessionAttendee } from './entities/live-session-attendee.entity';
import { LiveSessionResource } from './entities/live-session-resource.entity';
import { LiveSessionsService } from './live-session.service';
import { LiveSessionsResolver } from './live-session.resolver';
import { LiveSessionController } from './live-session.controller';

import { IvsModule } from '../../infrastructure/ivs/ivs.module';
import { MailModule } from '../../infrastructure/mail/mail.module';
import { AuthModule } from '../auth/auth.module';
import { S3Module } from '../../infrastructure/s3/s3.module';
import { NotificationSettingsModule } from '../notifications/notification.settings.module';
import { ChatModule } from '../chat/chat.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([LiveSession, LiveSessionAttendee, LiveSessionResource]),
    MulterModule.register({ storage: memoryStorage() }),
    IvsModule,
    MailModule,
    AuthModule,
    S3Module,
    NotificationSettingsModule,
    // ChatModule exports LiveSessionGateway so the service can broadcast
    // resource-share messages into the live chat room.
    ChatModule,
  ],
  providers: [LiveSessionsService, LiveSessionsResolver],
  controllers: [LiveSessionController],
  exports: [LiveSessionsService],
})
export class LiveSessionsModule {}