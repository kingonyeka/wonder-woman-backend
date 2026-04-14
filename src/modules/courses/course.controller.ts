import {
  Controller,
  Post,
  Delete,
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
import { CoursesService } from './courses.service';
import { S3Service } from '../../infrastructure/s3/s3.service';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { Course } from './entities/course.entity';
import { CourseLecture } from './entities/course-lecture.entity';
import { CourseResource } from './entities/course-resource.entity';

/**
 * REST controller for file uploads that can't go through GraphQL.
 *
 *   POST /courses/:id/thumbnail  — upload course thumbnail image (Image 1 cards, Image 7)
 *   POST /courses/:id/promo      — upload short promo video (play button on Image 1 cards)
 *
 * All other course operations live in courses.resolver.ts as GraphQL mutations.
 */
@Controller('courses')
@UseGuards(JwtAuthGuard)
export class CoursesController {
  constructor(
    private readonly coursesService: CoursesService,
    private readonly s3Service: S3Service,
  ) {}

  /**
   * POST /courses/:id/thumbnail
   * Content-Type: multipart/form-data
   * Field name: "thumbnail"
   *
   * Uploads to S3 at wws/courses/thumbnails/
   * Automatically resized to 1280×720 (16:9) to match card layout (Image 1).
   * Deletes the old thumbnail from S3 if one existed.
   *
   * Frontend usage:
   *   const formData = new FormData()
   *   formData.append('thumbnail', file)
   *   await fetch(`/courses/${courseId}/thumbnail`, {
   *     method: 'POST',
   *     headers: { Authorization: `Bearer ${token}` },
   *     body: formData,
   *   })
   */
  @Post(':id/thumbnail')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('thumbnail', {
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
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
  async uploadThumbnail(
    @Param('id') courseId: string,
    @Req() req: Request & { user: any },
    @UploadedFile() file: Express.Multer.File,
  ): Promise<Course> {
    if (!file) {
      throw new BadRequestException(
        'No file uploaded. Send a file with field name "thumbnail"',
      );
    }

    const course = await this.coursesService.getCourseById(courseId);

    // Delete old thumbnail from S3 if it exists
    if (course.thumbnailPublicId) {
      await this.s3Service.deleteFile(course.thumbnailPublicId, 'image');
    }

    const result = await this.s3Service.uploadCourseThumbnail(file);

    // Persist the new thumbnail on the course
    return this.coursesService.updateCourse(
      {
        id: courseId,
        // @ts-ignore — thumbnailUrl and thumbnailPublicId are internal fields
        thumbnailUrl: result.secure_url,
        thumbnailPublicId: result.public_id,
      },
      req.user.id,
    );
  }

  /**
   * POST /courses/:id/promo
   * Content-Type: multipart/form-data
   * Field name: "promo"
   *
   * Uploads a short promo video to S3 (wws/courses/promos/).
   * This plays when users hover over a course card (Image 1 play button).
   * Max 100MB — keep promos short (30-90 seconds recommended).
   */
  @Post(':id/promo')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('promo', {
      limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
      fileFilter: (_req, file, cb) => {
        const allowed = ['video/mp4', 'video/webm', 'video/quicktime'];
        if (!allowed.includes(file.mimetype)) {
          return cb(
            new BadRequestException(
              `Unsupported file type: ${file.mimetype}. Allowed: mp4, webm, mov`,
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async uploadPromoVideo(
    @Param('id') courseId: string,
    @Req() req: Request & { user: any },
    @UploadedFile() file: Express.Multer.File,
  ): Promise<Course> {
    if (!file) {
      throw new BadRequestException(
        'No file uploaded. Send a file with field name "promo"',
      );
    }

    const result = await this.s3Service.uploadPromoVideo(file);

    return this.coursesService.updateCourse(
      {
        id: courseId,
        // @ts-ignore
        promoVideoPlaybackId: result.public_id,
      },
      req.user.id,
    );
  }

  /**
   * POST /courses/:id/resource
   * Content-Type: multipart/form-data
   * Fields: "resource" (file), "title" (string)
   *
   * Uploads a downloadable resource (PDF, doc, etc.) to S3.
   */
  @Post(':id/resource')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('resource', {
      limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
    }),
  )
  async uploadResource(
    @Param('id') courseId: string,
    @Req() req: Request & { user: any },
    @UploadedFile() file: Express.Multer.File,
    @Body('title') title: string,
  ): Promise<CourseResource> {
    if (!file) throw new BadRequestException('No file uploaded. Use field name "resource"');
    if (!title) throw new BadRequestException('Resource title is required');

    return this.coursesService.uploadCourseResource(courseId, file, title, req.user.id);
  }

  /**
   * DELETE /courses/resource/:resourceId
   */
  @Delete('resource/:resourceId')
  @HttpCode(HttpStatus.OK)
  async deleteResource(
    @Param('resourceId') resourceId: string,
    @Req() req: Request & { user: any },
  ) {
    return this.coursesService.deleteCourseResource(resourceId, req.user.id);
  }

  /**
   * POST /courses/lectures/:lectureId/video
   * Content-Type: multipart/form-data
   * Field name: "video"
   *
   * Creator uploads an MP4 lecture video. The file lands in S3 and a
   * MediaConvert HLS transcode job is submitted immediately. The lecture row
   * gets mediaConvertJobId set (isProcessing = true). Once the job completes,
   * the MediaConvert EventBridge webhook (POST /webhooks/mediaconvert) sets
   * playbackUrl and clears the job ID (isProcessing = false).
   *
   * Recommended: bump your proxy / ALB / nginx body size limit to at least 2 GB
   * for this route, or use a presigned S3 URL for very large files instead.
   */
  @Post('lectures/:lectureId/video')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('video', {
      limits: { fileSize: 2 * 1024 * 1024 * 1024 }, // 2 GB
      fileFilter: (_req, file, cb) => {
        const allowed = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'];
        if (!allowed.includes(file.mimetype)) {
          return cb(
            new BadRequestException(
              `Unsupported video type: ${file.mimetype}. Allowed: mp4, mov, avi, mkv`,
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async uploadLectureVideo(
    @Param('lectureId') lectureId: string,
    @Req() req: Request & { user: any },
    @UploadedFile() file: Express.Multer.File,
  ): Promise<CourseLecture> {
    if (!file) {
      throw new BadRequestException('No file uploaded. Send a video with field name "video"');
    }
    return this.coursesService.uploadLectureVideo(lectureId, file, req.user.id);
  }
}
// NOTE: The closing brace above ends the class. The lecture video upload
// endpoint is added by replacing the class closing — see str_replace below.
