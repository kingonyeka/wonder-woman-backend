// // src/infrastructure/queue/redis.module.ts
// import { Module } from '@nestjs/common';
// import { BullModule, BullModuleOptions } from '@nestjs/bull';
// import { ConfigModule, ConfigService } from '@nestjs/config';
// import redisConfig from './redis.config';

// @Module({
//   imports: [
//     BullModule.forRootAsync({
//       imports: [ConfigModule.forFeature(redisConfig)],
//       inject: [ConfigService],
//       useFactory: (config: ConfigService): BullModuleOptions => {
//         const redisUrl = config.get<string>('redis.url');
//         if (!redisUrl) {
//           throw new Error('REDIS_URL is not defined in environment variables');
//         }

//         return {
//           defaultOptions: {
//             connection: redisUrl,
//           },
//         };
//       },
//     }),
//   ],
//   exports: [BullModule],
// })
// export class RedisModule {}

import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import redisConfig from './redis.config';

@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule.forFeature(redisConfig)],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const redisUrl = config.get<string>('redis.url');
        if (!redisUrl) {
          throw new Error('REDIS_URL is not defined in environment variables');
        }
        return {
          connection: {
            url: redisUrl,
          },
        };
      },
    }),
  ],
  exports: [BullModule],
})
export class RedisModule {}
