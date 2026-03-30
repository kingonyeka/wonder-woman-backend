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
      context: ({ req }) => ({ req }),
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
  ],
  providers: [AppResolver],
})
export class AppModule {}
