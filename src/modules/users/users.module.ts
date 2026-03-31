import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { UsersService } from './users.service';
import { UsersResolver } from './users.resolver';
import { User } from './entities/user.entity';
import { UserProfile } from './entities/user-profile.entity';
import { AuthModule } from '../auth/auth.module';
import { UsersController } from './users.controller';
import { CloudinaryService } from 'src/infrastructure/cloudinary/cloudinary.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, UserProfile]),
    // memoryStorage keeps files in RAM buffer — never written to disk.
    // The buffer is what Cloudinary's upload_stream expects.
    MulterModule.register({ storage: memoryStorage() }),
    AuthModule,
  ],
  providers: [UsersService, UsersResolver, CloudinaryService],
  controllers: [UsersController],
  exports: [UsersService, CloudinaryService],
})
export class UsersModule {}