import {
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { UserProfile } from './entities/user-profile.entity';

/**
 * REST controller for operations that can't go through GraphQL.
 * Currently: avatar upload (multipart/form-data).
 *
 * All other user operations (updateProfile, changePassword, etc.)
 * live in users.resolver.ts as GraphQL mutations.
 */
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * POST /users/avatar
   * Content-Type: multipart/form-data
   * Field name: "avatar"
   *
   * Frontend usage (Next.js):
   *   const formData = new FormData()
   *   formData.append('avatar', file)
   *   await fetch('/users/avatar', {
   *     method: 'POST',
   *     headers: { Authorization: `Bearer ${token}` },
   *     body: formData,
   *   })
   *
   * Multer is configured inline here — no global config needed.
   * memoryStorage keeps the file in buffer, never touches disk.
   * 5MB limit enforced at the interceptor level before it even
   * reaches the service.
   */
  @Post('avatar')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: undefined, // uses memoryStorage by default
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
      fileFilter: (_req, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowed.includes(file.mimetype)) {
          return cb(
            new BadRequestException(
              `Unsupported file type: ${file.mimetype}. Allowed: jpeg, png, webp`,
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async uploadAvatar(
    @Req() req: Request & { user: any },
    @UploadedFile() file: Express.Multer.File,
  ): Promise<UserProfile> {
    if (!file) {
      throw new BadRequestException(
        'No file uploaded. Send a file with field name "avatar"',
      );
    }

    return this.usersService.uploadAvatar(req.user.id, file);
  }
}