import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { Post } from './entities/post.entity';
import { PostLike } from './entities/post-like.entity';
import { PostComment } from './entities/post-comment.entity';
import { Follow } from './entities/follow.entity';
import { SavedPost } from './entities/saved-post.entity';
import { UserProfile } from '../users/entities/user-profile.entity';

import { CommunityService } from './community.service';
import { CommunityResolver } from './community.resolver';
import { CommunityController } from './community.controller';

import { AuthModule } from '../auth/auth.module';
import { S3Module } from '../../infrastructure/s3/s3.module';
import { NotificationSettingsModule } from '../notifications/notification.settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Post, PostLike, PostComment, Follow, SavedPost, UserProfile]),
    MulterModule.register({ storage: memoryStorage() }),
    AuthModule,
    S3Module,
    NotificationSettingsModule,
  ],
  providers: [CommunityService, CommunityResolver],
  controllers: [CommunityController],
  exports: [CommunityService],
})
export class CommunityModule {}