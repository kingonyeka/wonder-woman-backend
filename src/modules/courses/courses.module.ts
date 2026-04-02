import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { Course } from './entities/course.entity';
import { CourseCategory } from './entities/course-category.entity';
import { CourseSection } from './entities/course-section.entity';
import { CourseLecture } from './entities/course-lecture.entity';
import { CourseEnrollment } from './entities/course-enrollment.entity';
import { CoursesService } from './courses.service';
import { CoursesResolver } from './courses.resolver';
import { CoursesController } from './course.controller';

import { MuxModule } from '../../infrastructure/mux/mux.module';
import { CloudinaryModule } from '../../infrastructure/cloudinary/cloudinary.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Course,
      CourseCategory,
      CourseSection,
      CourseLecture,
      CourseEnrollment,
    ]),

    MulterModule.register({ storage: memoryStorage() }),
    MuxModule,
    CloudinaryModule,
    AuthModule,
  ],
  providers: [CoursesService, CoursesResolver],
  controllers: [CoursesController],
  exports: [CoursesService],
})
export class CoursesModule {}
