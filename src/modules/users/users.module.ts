import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { UsersService } from './users.service';
import { UsersResolver } from './users.resolver';
import { UsersController } from './users.controller';
import { User } from './entities/user.entity';
import { UserProfile } from './entities/user-profile.entity';
import { UserStreak } from './entities/user-streak.entity';
import { AuthModule } from '../auth/auth.module';
import { S3Module } from '../../infrastructure/s3/s3.module';



@Module({
  imports: [
    TypeOrmModule.forFeature([User, UserProfile, UserStreak]),

    MulterModule.register({ storage: memoryStorage() }),

    AuthModule,

    S3Module,
  ],
  providers: [UsersService, UsersResolver],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}