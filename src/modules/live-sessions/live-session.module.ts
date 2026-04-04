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

import { MuxModule } from '../../infrastructure/mux/mux.module';
import { MailModule } from '../../infrastructure/mail/mail.module';
import { AuthModule } from '../auth/auth.module';
import { CloudinaryModule } from '../../infrastructure/cloudinary/cloudinary.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([LiveSession, LiveSessionAttendee, LiveSessionResource]),
    MulterModule.register({ storage: memoryStorage() }),
    MuxModule,
    MailModule,
    AuthModule,
    CloudinaryModule,
  ],
  providers: [LiveSessionsService, LiveSessionsResolver],
  controllers: [LiveSessionController],
  exports: [LiveSessionsService],
})
export class LiveSessionsModule {}
