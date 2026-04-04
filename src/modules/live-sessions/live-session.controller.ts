import {
  Controller,
  Post,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Req,
  HttpCode,
  HttpStatus,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { LiveSessionsService } from './live-session.service';
import { CloudinaryService } from '../../infrastructure/cloudinary/cloudinary.service';
import { LiveSession } from './entities/live-session.entity';
import { LiveSessionResource } from './entities/live-session-resource.entity';

@Controller('live-sessions')
@UseGuards(JwtAuthGuard)
export class LiveSessionController {
  constructor(
    private readonly sessionsService: LiveSessionsService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Post(':id/thumbnail')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('thumbnail', {
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowed.includes(file.mimetype)) {
          return cb(new BadRequestException(`Unsupported type: ${file.mimetype}`), false);
        }
        cb(null, true);
      },
    }),
  )
  async uploadThumbnail(
    @Param('id') sessionId: string,
    @Req() req: Request & { user: any },
    @UploadedFile() file: Express.Multer.File,
  ): Promise<LiveSession> {
    if (!file) throw new BadRequestException('No file uploaded. Use field name "thumbnail"');
    return this.sessionsService.uploadThumbnail(sessionId, file, req.user.id);
  }

  @Post(':id/resource')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('resource', {
      limits: { fileSize: 50 * 1024 * 1024 },
    }),
  )
  async uploadResource(
    @Param('id') sessionId: string,
    @Req() req: Request & { user: any },
    @UploadedFile() file: Express.Multer.File,
    @Body('title') title: string,
  ): Promise<LiveSessionResource> {
    if (!file) throw new BadRequestException('No file uploaded. Use field name "resource"');
    if (!title) throw new BadRequestException('Resource title is required');
    return this.sessionsService.uploadSessionFile(sessionId, file, title, req.user.id);
  }
}
