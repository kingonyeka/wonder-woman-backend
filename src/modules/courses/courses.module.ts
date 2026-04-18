import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { Course } from './entities/course.entity';
import { CourseCategory } from './entities/course-category.entity';
import { CourseSection } from './entities/course-section.entity';
import { CourseLecture } from './entities/course-lecture.entity';
import { CourseEnrollment } from './entities/course-enrollment.entity';
import { LectureProgress } from './entities/lecture-progress.entity';
import { CourseResource } from './entities/course-resource.entity';
import { CourseReview } from './entities/course-review.entity';
import { CoursesService } from './courses.service';
import { CoursesResolver } from './courses.resolver';
import { CoursesController } from './course.controller';
import { MailModule } from '../../infrastructure/mail/mail.module';

import { MediaConvertModule } from '../../infrastructure/mediaconvert/mediaconvert.module';
import { S3Module } from '../../infrastructure/s3/s3.module';
import { AuthModule } from '../auth/auth.module';
import { NotificationSettingsModule } from '../notifications/notification.settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Course,
      CourseCategory,
      CourseSection,
      CourseLecture,
      CourseEnrollment,
      LectureProgress,
      CourseResource,
      CourseReview,
    ]),

    MulterModule.register({ storage: memoryStorage() }),
    MediaConvertModule,
    S3Module,
    AuthModule,
    MailModule,
    NotificationSettingsModule,
  ],
  providers: [CoursesService, CoursesResolver],
  controllers: [CoursesController],
  exports: [CoursesService],
})
export class CoursesModule {}