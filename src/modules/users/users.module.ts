import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { UsersService } from './users.service';
import { UsersResolver } from './users.resolver';
import { UsersController } from './users.controller';
import { User } from './entities/user.entity';
import { UserProfile } from './entities/user-profile.entity';
import { AuthModule } from '../auth/auth.module';
import { CloudinaryModule } from '../../infrastructure/cloudinary/cloudinary.module';



@Module({
  imports: [
    TypeOrmModule.forFeature([User, UserProfile]),

    // memoryStorage keeps files in RAM buffer — never written to disk.
    // The buffer is what Cloudinary's upload_stream expects.
    MulterModule.register({ storage: memoryStorage() }),

    // Provides JwtAuthGuard and RolesGuard (used by UsersController and UsersResolver)
    AuthModule,

    // Provides CloudinaryService — no need to re-declare it in providers
    CloudinaryModule,
  ],
  providers: [UsersService, UsersResolver],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}