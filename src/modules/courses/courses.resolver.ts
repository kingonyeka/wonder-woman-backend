import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { CoursesService } from './courses.service';
import { Course } from './entities/course.entity';
import { CourseCategory } from './entities/course-category.entity';
import { CourseSection } from './entities/course-section.entity';
import { CourseLecture } from './entities/course-lecture.entity';
import {
  CreateCourseInput,
  UpdateCourseInput,
  CreateSectionInput,
  CreateLectureInput,
  CourseFilterInput,
  PaginatedCoursesResponse,
  MuxUploadResponse,
} from './dto/course.dto';

import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import { User, UserRole } from '../users/entities/user.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';

@Resolver(() => Course)
@UseGuards(JwtAuthGuard, RolesGuard)
export class CoursesResolver {
  constructor(private readonly coursesService: CoursesService) {}

  // ─── Public Queries ───────────────────────────────────────────────────────────

  /**
   * courses — main courses listing page (Image 1).
   * Search, filter by free/paid, category, sort, pagination.
   *
   * query {
   *   courses(filter: { page: 1, limit: 9, search: "lighting", isFree: false }) {
   *     courses { id title slug price isFree thumbnailUrl rating enrolledCount
   *               durationLabel totalLectures instructor { profile { firstName avatar } }
   *               category { name } }
   *     total totalPages hasNextPage totalFree totalPaid
   *   }
   * }
   */
  @Query(() => PaginatedCoursesResponse, { name: 'courses' })
  getCourses(
    @Args('filter', { defaultValue: {} }) filter: CourseFilterInput,
  ): Promise<PaginatedCoursesResponse> {
    return this.coursesService.getCourses(filter);
  }

  /**
   * course — course detail page by slug (Image 7).
   *
   * query {
   *   course(slug: "lighting-101-for-creators-part-one") {
   *     id title description price originalPrice isLimitedTimeOffer
   *     thumbnailUrl totalDurationSeconds durationLabel totalLectures
   *     downloadableResources hasCertificate hasLifetimeAccess hasMobileAccess
   *     enrolledCount rating ratingCount
   *     instructor { profile { firstName lastName avatar } }
   *     category { name }
   *     sections { id title order lectureCount
   *                lectures { id title type durationLabel isPreview order } }
   *   }
   * }
   */
  @Query(() => Course, { name: 'course' })
  getCourse(@Args('slug') slug: string): Promise<Course> {
    return this.coursesService.getCourseBySlug(slug);
  }

  /**
   * relatedCourses — "More in Design category" (Image 7 bottom).
   */
  @Query(() => [Course], { name: 'relatedCourses' })
  getRelatedCourses(
    @Args('courseId') courseId: string,
    @Args('limit', { type: () => Int, defaultValue: 3 }) limit: number,
  ): Promise<Course[]> {
    return this.coursesService.getRelatedCourses(courseId, limit);
  }

  /**
   * isEnrolled — check access before showing locked lectures (Image 7 🔒).
   */
  @Query(() => Boolean, { name: 'isEnrolled' })
  isEnrolled(
    @Args('courseId') courseId: string,
    @CurrentUser() user: User,
  ): Promise<boolean> {
    return this.coursesService.isEnrolled(courseId, user.id);
  }

  /**
   * myEnrollments — courses the user has access to (dashboard).
   */
  @Query(() => [Course], { name: 'myEnrollments' })
  getMyEnrollments(@CurrentUser() user: User): Promise<Course[]> {
    return this.coursesService.getMyEnrollments(user.id);
  }

  /**
   * categories — "All categories" dropdown (Image 1).
   */
  @Query(() => [CourseCategory], { name: 'categories' })
  getCategories(): Promise<CourseCategory[]> {
    return this.coursesService.getCategories();
  }

  // ─── Creator Mutations ────────────────────────────────────────────────────────

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => Course, { description: 'Creator: create a new course draft' })
  createCourse(
    @Args('input') input: CreateCourseInput,
    @CurrentUser() user: User,
  ): Promise<Course> {
    return this.coursesService.createCourse(input, user);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => Course, { description: 'Creator: update course details' })
  updateCourse(
    @Args('input') input: UpdateCourseInput,
    @CurrentUser() user: User,
  ): Promise<Course> {
    return this.coursesService.updateCourse(input, user.id);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => Course, { description: 'Creator: publish a draft course' })
  publishCourse(
    @Args('courseId') courseId: string,
    @CurrentUser() user: User,
  ): Promise<Course> {
    return this.coursesService.publishCourse(courseId, user.id);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => Course, { description: 'Creator: unpublish a course back to draft' })
  unpublishCourse(
    @Args('courseId') courseId: string,
    @CurrentUser() user: User,
  ): Promise<Course> {
    return this.coursesService.unpublishCourse(courseId, user.id);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  deleteCourse(
    @Args('courseId') courseId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.coursesService.deleteCourse(courseId, user.id);
  }

  // ─── Section mutations ────────────────────────────────────────────────────────

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => CourseSection)
  createSection(
    @Args('input') input: CreateSectionInput,
    @CurrentUser() user: User,
  ): Promise<CourseSection> {
    return this.coursesService.createSection(input, user.id);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  deleteSection(
    @Args('sectionId') sectionId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.coursesService.deleteSection(sectionId, user.id);
  }

  // ─── Lecture mutations ────────────────────────────────────────────────────────

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => CourseLecture)
  createLecture(
    @Args('input') input: CreateLectureInput,
    @CurrentUser() user: User,
  ): Promise<CourseLecture> {
    return this.coursesService.createLecture(input, user.id);
  }

  /**
   * getMuxUploadUrl — creator gets a direct upload URL for a lecture video.
   * Frontend uploads directly to Mux, then calls setLectureVideo with the assetId.
   */
  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => MuxUploadResponse)
  getMuxUploadUrl(): Promise<MuxUploadResponse> {
    return this.coursesService.getMuxUploadUrl();
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => CourseLecture)
  setLectureVideo(
    @Args('lectureId') lectureId: string,
    @Args('muxAssetId') muxAssetId: string,
    @Args('muxPlaybackId') muxPlaybackId: string,
    @Args('durationSeconds', { type: () => Int }) durationSeconds: number,
    @CurrentUser() user: User,
  ): Promise<CourseLecture> {
    return this.coursesService.setLectureVideo(
      lectureId,
      muxAssetId,
      muxPlaybackId,
      durationSeconds,
      user.id,
    );
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  deleteLecture(
    @Args('lectureId') lectureId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.coursesService.deleteLecture(lectureId, user.id);
  }

  // ─── User Mutations ───────────────────────────────────────────────────────────

  /**
   * enrollFree — "Enroll now" on free courses (Image 1 "Free" badge, Image 7).
   */
  @Mutation(() => MessageResponse)
  enrollFree(
    @Args('courseId') courseId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.coursesService.enrollFree(courseId, user);
  }

  // ─── Admin Mutations ──────────────────────────────────────────────────────────

  @Roles(UserRole.ADMIN)
  @Mutation(() => CourseCategory)
  createCategory(
    @Args('name') name: string,
    @Args('description', { nullable: true }) description?: string,
  ): Promise<CourseCategory> {
    return this.coursesService.createCategory(name, description);
  }

  @Roles(UserRole.ADMIN)
  @Query(() => PaginatedCoursesResponse, { name: 'adminCourses' })
  adminGetAllCourses(
    @Args('filter', { defaultValue: {} }) filter: CourseFilterInput,
  ): Promise<PaginatedCoursesResponse> {
    return this.coursesService.adminGetAllCourses(filter);
  }
}
