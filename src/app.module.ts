import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';

import { DatabaseModule } from './database/database.module';
import { RedisModule } from './infrastructure/queue/redis.module';
import { CloudinaryModule } from './infrastructure/cloudinary/cloudinary.module';
import { MuxModule } from './infrastructure/mux/mux.module';
import { MailModule } from './infrastructure/mail/mail.module';
import { AppResolver } from './app.resolver';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { NotificationSettingsModule } from './modules/notifications/notification.settings.module';
import { LiveSessionsModule } from './modules/live-sessions/live-session.module';
import { CoursesModule } from './modules/courses/courses.module';
import { OrdersModule } from './modules/orders/order.module';
import { CommunityModule } from './modules/community/community.module';
import { HelpCenterModule } from './modules/help-center/help-center.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';
import { ChatModule } from './modules/chat/chat.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      playground: true,
      // Disable CSRF prevention — security is handled by CORS + HttpOnly cookies
      csrfPrevention: false,
      // Expose BOTH req and res in the GraphQL context.
      // req is needed for reading cookies in JwtStrategy.
      // res is needed for setting/clearing cookies in AuthResolver login/logout mutations.
      context: ({ req, res }) => ({ req, res }),
    }),

    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),

    DatabaseModule,
    RedisModule,
    CloudinaryModule,
    MuxModule,
    MailModule,
    AuthModule,
    UsersModule,
    NotificationSettingsModule,
    LiveSessionsModule,
    CoursesModule,
    OrdersModule,
    CommunityModule,
    HelpCenterModule,
    WebhooksModule,
    ChatModule,
  ],
  providers: [AppResolver],
})
export class AppModule {}