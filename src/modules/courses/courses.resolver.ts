import { Resolver, Query, Mutation, Args, Int, Float, ID, ObjectType, Field } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { CoursesService } from './courses.service';
import { Course } from './entities/course.entity';
import { CourseCategory } from './entities/course-category.entity';
import { CourseSection } from './entities/course-section.entity';
import { CourseLecture } from './entities/course-lecture.entity';
import { LectureProgress } from './entities/lecture-progress.entity';
import { CourseResource } from './entities/course-resource.entity';
import { CourseReview } from './entities/course-review.entity';
import { CourseEnrollment } from './entities/course-enrollment.entity';
import {
  CreateCourseInput,
  UpdateCourseInput,
  CreateSectionInput,
  CreateLectureInput,
  CourseFilterInput,
  PaginatedCoursesResponse,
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

  @Query(() => PaginatedCoursesResponse, { name: 'courses' })
  getCourses(
    @Args('filter', { defaultValue: {} }) filter: CourseFilterInput,
  ): Promise<PaginatedCoursesResponse> {
    return this.coursesService.getCourses(filter);
  }

  @Query(() => Course, { name: 'course' })
  getCourse(@Args('slug') slug: string): Promise<Course> {
    return this.coursesService.getCourseBySlug(slug);
  }

  @Query(() => [Course], { name: 'relatedCourses' })
  getRelatedCourses(
    @Args('courseId') courseId: string,
    @Args('limit', { type: () => Int, defaultValue: 3 }) limit: number,
  ): Promise<Course[]> {
    return this.coursesService.getRelatedCourses(courseId, limit);
  }

  @Query(() => Boolean, { name: 'isEnrolled' })
  isEnrolled(
    @Args('courseId') courseId: string,
    @CurrentUser() user: User,
  ): Promise<boolean> {
    return this.coursesService.isEnrolled(courseId, user.id);
  }

  @Query(() => [Course], { name: 'myEnrollments' })
  getMyEnrollments(@CurrentUser() user: User): Promise<Course[]> {
    return this.coursesService.getMyEnrollments(user.id);
  }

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

  // ─── Section Mutations ────────────────────────────────────────────────────────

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

  // ─── Lecture Mutations ────────────────────────────────────────────────────────

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => CourseLecture)
  createLecture(
    @Args('input') input: CreateLectureInput,
    @CurrentUser() user: User,
  ): Promise<CourseLecture> {
    return this.coursesService.createLecture(input, user.id);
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
    @Args('description', { type: () => String, nullable: true }) description?: string,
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

  // ─── Lecture Playback ─────────────────────────────────────────────────────────

  @Query(() => CourseLecture, { name: 'enrolledLecture' })
  getEnrolledLecture(
    @Args('lectureId') lectureId: string,
    @CurrentUser() user: User,
  ): Promise<CourseLecture> {
    return this.coursesService.getEnrolledLecture(lectureId, user.id);
  }

  // ─── Lecture Progress ─────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse)
  markLectureComplete(
    @Args('lectureId') lectureId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.coursesService.markLectureComplete(lectureId, user.id);
  }

  @Query(() => [LectureProgress], { name: 'lectureProgress' })
  getLectureProgress(
    @Args('courseId') courseId: string,
    @CurrentUser() user: User,
  ): Promise<LectureProgress[]> {
    return this.coursesService.getLectureProgress(courseId, user.id);
  }

  /**
   * lastActiveCourse — returns the course the user most recently watched
   * a lecture in, along with their progress percentage.
   * Used by the WelcomeBanner "Resume last course" button.
   */
  @Query(() => LastActiveCourseResponse, { name: 'lastActiveCourse', nullable: true })
  getLastActiveCourse(
    @CurrentUser() user: User,
  ): Promise<{ course: Course; progressPercent: number } | null> {
    return this.coursesService.getLastActiveCourse(user.id);
  }

  // ─── Course Resources ─────────────────────────────────────────────────────────

  @Query(() => [CourseResource], { name: 'courseResources' })
  getCourseResources(@Args('courseId') courseId: string): Promise<CourseResource[]> {
    return this.coursesService.getCourseResources(courseId);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  deleteCourseResource(
    @Args('resourceId') resourceId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.coursesService.deleteCourseResource(resourceId, user.id);
  }

  // ─── Reviews ─────────────────────────────────────────────────────────────────

@Mutation(() => CourseReview)
submitReview(
  @Args('courseId') courseId: string,
  @Args('rating', { type: () => Int }) rating: number,
  @Args('comment', { type: () => String, nullable: true }) comment: string | undefined,
  @CurrentUser() user: User,
): Promise<CourseReview> {
  return this.coursesService.submitReview(courseId, rating, comment, user);
}

  @Query(() => [CourseReview], { name: 'courseReviews' })
  getCourseReviews(@Args('courseId') courseId: string): Promise<CourseReview[]> {
    return this.coursesService.getCourseReviews(courseId);
  }

  // Returns the current user's review for a course (if any), so the rating
  // prompt modal on the frontend knows whether to keep asking the learner.
  @Query(() => CourseReview, { name: 'myReviewForCourse', nullable: true })
  getMyReviewForCourse(
    @Args('courseId') courseId: string,
    @CurrentUser() user: User,
  ): Promise<CourseReview | null> {
    return this.coursesService.getMyReviewForCourse(courseId, user.id);
  }

  // ─── Reordering ───────────────────────────────────────────────────────────────

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  reorderSections(
    @Args('courseId') courseId: string,
    @Args('orderedIds', { type: () => [String] }) orderedIds: string[],
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.coursesService.reorderSections(courseId, orderedIds, user.id);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  reorderLectures(
    @Args('sectionId') sectionId: string,
    @Args('orderedIds', { type: () => [String] }) orderedIds: string[],
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.coursesService.reorderLectures(sectionId, orderedIds, user.id);
  }

  // ─── Creator Dashboard ────────────────────────────────────────────────────────

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Query(() => CreatorDashboardStats, { name: 'creatorDashboard' })
  getCreatorDashboard(@CurrentUser() user: User): Promise<CreatorDashboardStats> {
    return this.coursesService.getCreatorDashboard(user.id);
  }

  // ─── Learner Stats ────────────────────────────────────────────────────────────
  // Powers the four Overview Stats cards on the student dashboard.
  // Available to all authenticated users (students + creators).

  @Query(() => LearnerStatsResponse, { name: 'learnerStats' })
  getLearnerStats(@CurrentUser() user: User): Promise<LearnerStatsResponse> {
    return this.coursesService.getLearnerStats(user.id);
  }

  @Query(() => [CertificateItem], { name: 'myCertificates' })
  getMyCertificates(@CurrentUser() user: User): Promise<CertificateItem[]> {
    return this.coursesService.getMyCertificates(user.id);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Query(() => [EarningsChartPoint], { name: 'earningsChart' })
  getEarningsChart(
    @CurrentUser() user: User,
    @Args('period', { type: () => String, defaultValue: 'month' }) period: 'week' | 'month' | 'year',
  ): Promise<EarningsChartPoint[]> {
    return this.coursesService.getCreatorEarningsChart(user.id, period);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Query(() => [CourseEnrollment], { name: 'recentEnrollments' })
  getRecentEnrollments(
    @CurrentUser() user: User,
    @Args('limit', { type: () => Int, defaultValue: 10 }) limit: number,
  ): Promise<CourseEnrollment[]> {
    return this.coursesService.getRecentEnrollments(user.id, limit);
  }

  @Roles(UserRole.CREATOR, UserRole.ADMIN)
  @Query(() => [Course], { name: 'topCourses' })
  getTopCourses(
    @CurrentUser() user: User,
    @Args('limit', { type: () => Int, defaultValue: 5 }) limit: number,
  ): Promise<Course[]> {
    return this.coursesService.getTopCourses(user.id, limit);
  }

  @Query(() => CreatorPublicProfile, { name: 'creatorProfile' })
  getCreatorProfile(@Args('userId') userId: string): Promise<CreatorPublicProfile> {
    return this.coursesService.getCreatorPublicProfile(userId);
  }
}

// ─── Response Types ───────────────────────────────────────────────────────────

@ObjectType()
class LastActiveCourseResponse {
  @Field(() => Course)
  course!: Course;

  @Field(() => Int)
  progressPercent!: number;
}

@ObjectType()
class CreatorDashboardStats {
  @Field(() => Int) totalStudents!: number;
  @Field(() => Float) totalEarnings!: number;
  @Field(() => Int) totalCourses!: number;
  @Field(() => Int) totalLiveSessions!: number;
}

@ObjectType()
class EarningsChartPoint {
  @Field() date!: string;
  @Field(() => Float) amount!: number;
}

@ObjectType()
class CertificateItem {
  @Field(() => ID) enrollmentId!: string;
  @Field(() => ID) courseId!: string;
  @Field() courseTitle!: string;
  @Field({ nullable: true }) courseThumbnailUrl?: string;
  @Field({ nullable: true }) creatorName?: string;
  @Field() certificateUrl!: string;
  @Field() completedAt!: Date;
}

@ObjectType()
class CreatorPublicProfile {
  @Field(() => User) user!: User;
  @Field(() => Int) totalStudents!: number;
  @Field(() => Int) totalCourses!: number;
  @Field(() => Float) avgRating!: number;
  @Field(() => [Course]) courses!: Course[];
}


@ObjectType()
class LearnerStatsResponse {
  @Field(() => Int)
  coursesCompleted!: number;

  @Field(() => Int)
  coursesOngoing!: number;

  @Field(() => Int)
  certificatesEarned!: number;

  @Field(() => Float)
  hoursLearned!: number;
}