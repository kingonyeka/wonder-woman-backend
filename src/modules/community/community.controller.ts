import {
  Controller, Post, Param, UseGuards, UseInterceptors,
  UploadedFile, BadRequestException, Req, HttpCode, HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { CommunityService } from './community.service';

@Controller('community')
@UseGuards(JwtAuthGuard)
export class CommunityController {
  constructor(private readonly communityService: CommunityService) {}

  /**
   * POST /community/post/:id/media
   * Field name: "media" — image or video file, max 100MB
   */
  @Post('post/:id/media')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('media', {
      limits: { fileSize: 100 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];
        if (!allowed.includes(file.mimetype)) {
          return cb(new BadRequestException(`Unsupported type: ${file.mimetype}`), false);
        }
        cb(null, true);
      },
    }),
  )
  async uploadMedia(
    @Param('id') postId: string,
    @Req() req: Request & { user: any },
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No file uploaded. Use field name "media"');
    return this.communityService.uploadPostMedia(postId, file, req.user.id);
  }

  /**
   * POST /community/comment/:id/media
   * Field name: "media" — image only, max 10MB.
   * Used by the discussion composer to attach images to comments and replies.
   * Videos are intentionally not allowed in nested threads (out of scope for v1).
   */
  @Post('comment/:id/media')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('media', {
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (!allowed.includes(file.mimetype)) {
          return cb(new BadRequestException(`Unsupported type: ${file.mimetype}`), false);
        }
        cb(null, true);
      },
    }),
  )
  async uploadCommentMedia(
    @Param('id') commentId: string,
    @Req() req: Request & { user: any },
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No file uploaded. Use field name "media"');
    return this.communityService.uploadCommentMedia(commentId, file, req.user.id);
  }
}