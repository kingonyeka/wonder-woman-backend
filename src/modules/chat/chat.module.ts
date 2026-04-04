import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { ChatMessage } from './entities/chat-message.entity';
import { User } from '../users/entities/user.entity';
import { LiveSessionGateway } from './live-session.gateway';
import { ChatResolver } from './chat.resolver';

import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChatMessage, User]),

    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
      }),
    }),

    AuthModule,
  ],
  providers: [LiveSessionGateway, ChatResolver],
  exports: [LiveSessionGateway],
})
export class ChatModule {}
