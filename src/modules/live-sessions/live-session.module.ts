import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { LiveSession } from './entities/live-session.entity';
import { LiveSessionAttendee } from './entities/live-session-attendee.entity';
import { LiveSessionResource } from './entities/live-session-resource.entity';
import { LiveSessionsService } from './live-session.service';
import { LiveSessionsResolver } from './live-session.resolver';

import { MuxModule } from '../../infrastructure/mux/mux.module';
import { MailModule } from '../../infrastructure/mail/mail.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([LiveSession, LiveSessionAttendee, LiveSessionResource]),
    MuxModule,    // provides MuxService
    MailModule,   // provides LiveSessionMail
    AuthModule,   // provides JwtAuthGuard, RolesGuard
  ],
  providers: [LiveSessionsService, LiveSessionsResolver],
  exports: [LiveSessionsService],
})
export class LiveSessionsModule {}