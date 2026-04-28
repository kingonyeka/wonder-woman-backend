import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, In } from 'typeorm';

import { Course, CourseStatus } from './entities/course.entity';
import { CourseCategory } from './entities/course-category.entity';
import { CourseSection } from './entities/course-section.entity';
import { CourseLecture } from './entities/course-lecture.entity';
import { CourseEnrollment } from './entities/course-enrollment.entity';
import { LectureProgress } from './entities/lecture-progress.entity';
import { CourseResource } from './entities/course-resource.entity';
import { CourseReview } from './entities/course-review.entity';
import {
  CreateCourseInput,
  UpdateCourseInput,
  CreateSectionInput,
  CreateLectureInput,
  CourseFilterInput,
  PaginatedCoursesResponse,
} from './dto/course.dto';

import { User, UserRole } from '../users/entities/user.entity';
import { MediaConvertService } from '../../infrastructure/mediaconvert/mediaconvert.service';
import { S3Service } from '../../infrastructure/s3/s3.service';
import { EnrollmentMail } from '../../infrastructure/mail/templates/enrollment.mail';
import { CertificateMail } from '../../infrastructure/mail/templates/certificate.mail';
import { NotificationService } from '../notifications/notification.service';
import { NotificationType } from '../notifications/entities/notification.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private courseRepo: Repository<Course>,

    @InjectRepository(CourseCategory)
    private categoryRepo: Repository<CourseCategory>,

    @InjectRepository(CourseSection)
    private sectionRepo: Repository<CourseSection>,

    @InjectRepository(CourseLecture)
    private lectureRepo: Repository<CourseLecture>,

    @InjectRepository(CourseEnrollment)
    private enrollmentRepo: Repository<CourseEnrollment>,

    @InjectRepository(LectureProgress)
    private progressRepo: Repository<LectureProgress>,

    @InjectRepository(CourseResource)
    private resourceRepo: Repository<CourseResource>,

    @InjectRepository(CourseReview)
    private reviewRepo: Repository<CourseReview>,

    private mediaConvertService: MediaConvertService,
    private s3Service: S3Service,
    private enrollmentMail: EnrollmentMail,
    private certificateMail: CertificateMail,
    private notificationService: NotificationService,
  ) {}

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  private async findCourseOrFail(id: string): Promise<Course> {
    const course = await this.courseRepo.findOne({ where: { id } });
    if (!course) throw new NotFoundException('Course not found');
    return course;
  }

  private assertIsInstructor(course: Course, userId: string): void {
    if (course.instructorId !== userId) {
      throw new ForbiddenException('Only the course instructor can do this');
    }
  }

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  // ─── Public Queries ───────────────────────────────────────────────────────────

  /**
   * getCourses — powers the main Courses listing page (Image 1).
   * Supports search, free/paid filter, category filter, sort, pagination.
   * Also returns totalFree and totalPaid for the filter tab counts.
   */
  async getCourses(filter: CourseFilterInput): Promise<PaginatedCoursesResponse> {
    const { page, limit, search, isFree, categoryId, sortBy, sortOrder } = filter;
    const skip = (page - 1) * limit;

    const validSortFields: Record<string, string> = {
      createdAt: 'course.createdAt',
      title: 'course.title',
      price: 'course.price',
      rating: 'course.rating',
      enrolledCount: 'course.enrolledCount',
    };

    const orderField = validSortFields[sortBy] ?? 'course.createdAt';
    const orderDir = sortOrder === 'ASC' ? 'ASC' : 'DESC';

    const qb = this.courseRepo
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .leftJoinAndSelect('instructor.profile', 'profile')
      .leftJoinAndSelect('course.category', 'category')
      .where('course.status = :status', { status: CourseStatus.PUBLISHED });

    if (search) {
      qb.andWhere(
        '(course.title ILIKE :search OR profile.firstName ILIKE :search OR profile.lastName ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (isFree === true) {
      qb.andWhere('course.price = 0');
    } else if (isFree === false) {
      qb.andWhere('course.price > 0');
    }

    if (categoryId) {
      qb.andWhere('course.categoryId = :categoryId', { categoryId });
    }

    const [courses, total] = await qb
      .orderBy(orderField, orderDir)
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    // Get filter tab counts
    const [totalFree, totalPaid] = await Promise.all([
      this.courseRepo.count({
        where: { status: CourseStatus.PUBLISHED, price: 0 as any },
      }),
      this.courseRepo
        .createQueryBuilder('c')
        .where('c.status = :status', { status: CourseStatus.PUBLISHED })
        .andWhere('c.price > 0')
        .getCount(),
    ]);

    return {
      courses,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      totalFree,
      totalPaid,
    };
  }

  /**
   * getCourseBySlug — powers the course detail page (Image 7).
   * Returns full course with sections, lectures, instructor info.
   */
  async getCourseBySlug(slug: string): Promise<Course> {
    const course = await this.courseRepo.findOne({ where: { slug } });
    if (!course) throw new NotFoundException('Course not found');
    return course;
  }

  async getCourseById(id: string): Promise<Course> {
    return this.findCourseOrFail(id);
  }

  /**
   * getRelatedCourses — "More in Design category" section (Image 7 bottom).
   */
  async getRelatedCourses(courseId: string, limit = 3): Promise<Course[]> {
    const course = await this.findCourseOrFail(courseId);

    if (!course.categoryId) return [];

    return this.courseRepo.find({
      where: {
        categoryId: course.categoryId,
        status: CourseStatus.PUBLISHED,
      },
      take: limit + 1, // fetch one extra
      order: { enrolledCount: 'DESC' },
    }).then((courses) =>
      // exclude the current course
      courses.filter((c) => c.id !== courseId).slice(0, limit),
    );
  }

  /**
   * isEnrolled — check if a user has access to a course.
   * Used to decide whether to show locked 🔒 lectures (Image 7).
   */
  async isEnrolled(courseId: string, userId: string): Promise<boolean> {
    const enrollment = await this.enrollmentRepo.findOne({
      where: { courseId, userId },
    });
    return !!enrollment;
  }

  async getMyEnrollments(userId: string): Promise<Course[]> {
    const enrollments = await this.enrollmentRepo.find({
      where: { userId },
      relations: ['course'],
      order: { enrolledAt: 'DESC' },
    });
    return enrollments.map((e) => e.course);
  }

  async getCategories(): Promise<CourseCategory[]> {
    return this.categoryRepo.find({ order: { name: 'ASC' } });
  }

  // ─── Creator Mutations ────────────────────────────────────────────────────────

  async createCourse(input: CreateCourseInput, instructor: User): Promise<Course> {
    if (instructor.role !== UserRole.CREATOR && instructor.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only creators can create courses');
    }

    const baseSlug = this.generateSlug(input.title);
    let slug = baseSlug;
    let counter = 1;

    // Ensure slug is unique
    while (await this.courseRepo.findOne({ where: { slug } })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const course = this.courseRepo.create({
      ...input,
      slug,
      instructor,
      instructorId: instructor.id,
      status: CourseStatus.DRAFT,
    });

    return this.courseRepo.save(course);
  }

  async updateCourse(input: UpdateCourseInput, userId: string): Promise<Course> {
    const course = await this.findCourseOrFail(input.id);
    this.assertIsInstructor(course, userId);

    const { id, ...updates } = input;
    Object.assign(course, updates);

    return this.courseRepo.save(course);
  }

  async publishCourse(courseId: string, userId: string): Promise<Course> {
    const course = await this.findCourseOrFail(courseId);
    this.assertIsInstructor(course, userId);

    if (course.status === CourseStatus.PUBLISHED) {
      throw new ConflictException('Course is already published');
    }

    if (!course.sections?.length) {
      throw new BadRequestException(
        'Cannot publish a course with no sections. Add content first.',
      );
    }

    course.status = CourseStatus.PUBLISHED;
    return this.courseRepo.save(course);
  }

  async unpublishCourse(courseId: string, userId: string): Promise<Course> {
    const course = await this.findCourseOrFail(courseId);
    this.assertIsInstructor(course, userId);

    course.status = CourseStatus.DRAFT;
    return this.courseRepo.save(course);
  }

  async deleteCourse(courseId: string, userId: string): Promise<MessageResponse> {
    const course = await this.findCourseOrFail(courseId);
    this.assertIsInstructor(course, userId);

    await this.courseRepo.softDelete({ id: courseId });
    return { success: true, message: 'Course deleted successfully' };
  }

  // ─── Sections ─────────────────────────────────────────────────────────────────

  async createSection(input: CreateSectionInput, userId: string): Promise<CourseSection> {
    const course = await this.findCourseOrFail(input.courseId);
    this.assertIsInstructor(course, userId);

    const section = this.sectionRepo.create({
      title: input.title,
      order: input.order,
      course,
      courseId: course.id,
    });

    return this.sectionRepo.save(section);
  }

  async deleteSection(sectionId: string, userId: string): Promise<MessageResponse> {
    const section = await this.sectionRepo.findOne({
      where: { id: sectionId },
      relations: ['course'],
    });
    if (!section) throw new NotFoundException('Section not found');
    this.assertIsInstructor(section.course, userId);

    await this.sectionRepo.remove(section);
    return { success: true, message: 'Section deleted' };
  }

  // ─── Lectures ─────────────────────────────────────────────────────────────────

  async createLecture(input: CreateLectureInput, userId: string): Promise<CourseLecture> {
    const section = await this.sectionRepo.findOne({
      where: { id: input.sectionId },
      relations: ['course'],
    });
    if (!section) throw new NotFoundException('Section not found');
    this.assertIsInstructor(section.course, userId);

    const lecture = this.lectureRepo.create({
      title: input.title,
      type: input.type as any,
      durationSeconds: input.durationSeconds,
      order: input.order,
      isPreview: input.isPreview,
      content: input.content,
      section,
      sectionId: section.id,
    });

    return this.lectureRepo.save(lecture);
  }

  /**
   * uploadLectureVideo — creator uploads an MP4 directly to the backend.
   * The file lands in S3 and a MediaConvert HLS transcode job is submitted.
   * The lecture row gets mediaConvertJobId set immediately (status: processing).
   * When the job completes, the MediaConvert webhook sets playbackUrl.
   */
  async uploadLectureVideo(
    lectureId: string,
    file: Express.Multer.File,
    userId: string,
  ): Promise<CourseLecture> {
    const lecture = await this.lectureRepo.findOne({
      where: { id: lectureId },
      relations: ['section', 'section.course'],
    });
    if (!lecture) throw new NotFoundException('Lecture not found');
    this.assertIsInstructor(lecture.section.course, userId);

    const { jobId } = await this.mediaConvertService.uploadAndTranscode(file, lectureId);

    lecture.mediaConvertJobId = jobId;
    // Clear any old playbackUrl so isProcessing returns true
    lecture.playbackUrl = undefined;

    return this.lectureRepo.save(lecture);
  }

  async deleteLecture(lectureId: string, userId: string): Promise<MessageResponse> {
    const lecture = await this.lectureRepo.findOne({
      where: { id: lectureId },
      relations: ['section', 'section.course'],
    });
    if (!lecture) throw new NotFoundException('Lecture not found');
    this.assertIsInstructor(lecture.section.course, userId);

    await this.lectureRepo.remove(lecture);
    return { success: true, message: 'Lecture deleted' };
  }

  // ─── Free Enrollment ──────────────────────────────────────────────────────────

  /**
   * enrollFree — "Enroll now" button for free courses (Image 1: "Free" badge).
   * Paid courses go through the cart/checkout flow instead.
   */
  async enrollFree(courseId: string, user: User): Promise<MessageResponse> {
    const course = await this.findCourseOrFail(courseId);

    if (!course.isFree) {
      throw new BadRequestException(
        'This is a paid course. Please add it to your cart and checkout.',
      );
    }

    if (course.status !== CourseStatus.PUBLISHED) {
      throw new BadRequestException('This course is not available');
    }

    const existing = await this.enrollmentRepo.findOne({
      where: { courseId, userId: user.id },
    });

    if (existing) {
      throw new ConflictException('You are already enrolled in this course');
    }

    await this.enrollmentRepo.save(
      this.enrollmentRepo.create({
        course,
        courseId,
        user,
        userId: user.id,
        isPaid: false,
      }),
    );

    await this.courseRepo.increment({ id: courseId }, 'enrolledCount', 1);

    // Send enrollment confirmation email (non-blocking)
    const instructorName = course.instructor?.profile
      ? `${course.instructor.profile.firstName} ${course.instructor.profile.lastName}`.trim()
      : undefined;

    this.enrollmentMail
      .send(
        user.email,
        user.profile?.firstName || 'Student',
        course.title,
        course.slug,
        course.thumbnailUrl,
        instructorName,
        course.totalLectures,
        course.durationLabel,
      )
      .catch(() => null);

    // In-app notification for the free enrollment
    this.notificationService
      .create(
        user.id,
        NotificationType.ENROLLMENT,
        `Enrolled in ${course.title}`,
        `You now have access to "${course.title}". Start watching anytime.`,
        { courseId, courseSlug: course.slug },
      )
      .catch(() => null);

    return { success: true, message: 'You are now enrolled in this course' };
  }

  // ─── Admin mutations ──────────────────────────────────────────────────────────

  async createCategory(name: string, description?: string): Promise<CourseCategory> {
    const existing = await this.categoryRepo.findOne({ where: { name } });
    if (existing) throw new ConflictException('Category already exists');

    return this.categoryRepo.save(
      this.categoryRepo.create({ name, description }),
    );
  }

  async adminGetAllCourses(filter: CourseFilterInput): Promise<PaginatedCoursesResponse> {
    const { page, limit, search } = filter;
    const skip = (page - 1) * limit;

    const qb = this.courseRepo
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .leftJoinAndSelect('instructor.profile', 'profile')
      .leftJoinAndSelect('course.category', 'category');

    if (search) {
      qb.where('course.title ILIKE :search', { search: `%${search}%` });
    }

    const [courses, total] = await qb
      .orderBy('course.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      courses,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      totalFree: 0,
      totalPaid: 0,
    };
  }

  // ─── Phase 2: Lecture playback (access-controlled) ───────────────────────────

  /**
   * getEnrolledLecture — returns playbackUrl ONLY for enrolled users.
   * Throws ForbiddenException if user is not enrolled (or lecture has no video).
   */
  async getEnrolledLecture(lectureId: string, userId: string): Promise<CourseLecture> {
    const lecture = await this.lectureRepo.findOne({
      where: { id: lectureId },
      relations: ['section', 'section.course'],
    });
    if (!lecture) throw new NotFoundException('Lecture not found');

    // Allow preview lectures without enrollment check
    if (!lecture.isPreview) {
      const enrolled = await this.enrollmentRepo.findOne({
        where: { courseId: lecture.section.courseId, userId },
      });
      if (!enrolled) {
        throw new ForbiddenException('You must be enrolled to watch this lecture');
      }
    }

    return lecture;
  }

  // ─── Phase 2: Lecture Progress ───────────────────────────────────────────────

  async markLectureComplete(lectureId: string, userId: string): Promise<MessageResponse> {
    const lecture = await this.lectureRepo.findOne({
      where: { id: lectureId },
      relations: ['section'],
    });
    if (!lecture) throw new NotFoundException('Lecture not found');

    const enrolled = await this.enrollmentRepo.findOne({
      where: { courseId: lecture.section.courseId, userId },
    });
    if (!enrolled) throw new ForbiddenException('You must be enrolled in this course');

    const existing = await this.progressRepo.findOne({ where: { lectureId, userId } });
    if (!existing) {
      await this.progressRepo.save(
        this.progressRepo.create({ lectureId, userId, courseId: lecture.section.courseId }),
      );
    }

    // Check if all lectures in the course are now complete
    await this.checkCourseCompletion(lecture.section.courseId, userId, enrolled);

    return { success: true, message: 'Lecture marked as complete' };
  }

  async getLectureProgress(courseId: string, userId: string): Promise<LectureProgress[]> {
    return this.progressRepo.find({ where: { courseId, userId } });
  }

  async getLastActiveCourse(
    userId: string,
  ): Promise<{ course: Course; progressPercent: number } | null> {
    // Find the most recently watched lecture across all courses
    const lastProgress = await this.progressRepo.findOne({
      where: { userId },
      order: { completedAt: 'DESC' },
    });

    if (!lastProgress) return null;

    // Load the full course with sections and lectures for progress calculation
    const course = await this.courseRepo.findOne({
      where: { id: lastProgress.courseId },
      relations: ['sections', 'sections.lectures'],
    });

    if (!course) return null;

    const totalLectures = course.sections?.reduce(
      (sum, s) => sum + (s.lectures?.length ?? 0),
      0,
    ) ?? 0;

    if (totalLectures === 0) return { course, progressPercent: 0 };

    const completedCount = await this.progressRepo.count({
      where: { courseId: course.id, userId },
    });

    const progressPercent = Math.round((completedCount / totalLectures) * 100);

    return { course, progressPercent };
  }

  private async checkCourseCompletion(
    courseId: string,
    userId: string,
    enrollment: CourseEnrollment,
  ): Promise<void> {
    const course = await this.courseRepo.findOne({ where: { id: courseId } });
    if (!course) return;

    const totalLectures = course.totalLectures;
    if (totalLectures === 0) return;

    const completedCount = await this.progressRepo.count({ where: { courseId, userId } });

    if (completedCount >= totalLectures && !enrollment.certificateUrl) {
      // Mark as completed with a certificate placeholder URL
      const certificateUrl = `https://wonderwomanschool.com/certificates/${userId}-${courseId}`;
      enrollment.certificateUrl = certificateUrl;
      await this.enrollmentRepo.save(enrollment);

      // Send certificate email
      const user = enrollment.user;
      if (user?.email) {
        await this.certificateMail.send(
          user.email,
          user.profile?.firstName || 'Student',
          course.title,
          certificateUrl,
        );
      }

      // In-app certificate notification
      this.notificationService
        .create(
          userId,
          NotificationType.CERTIFICATE,
          'Certificate earned!',
          `Congratulations — you completed "${course.title}". Your certificate is ready.`,
          { courseId, certificateUrl },
        )
        .catch(() => null);
    }
  }

  // ─── Phase 2: Course Resources ───────────────────────────────────────────────

 async uploadCourseResource(
    courseId: string,
    file: Express.Multer.File,
    title: string,
    userId: string,
  ): Promise<CourseResource> {
    const course = await this.findCourseOrFail(courseId);
    this.assertIsInstructor(course, userId);

    const result = await this.s3Service.uploadResource(file);

    // Derive fileType from the original filename extension (e.g. "pdf", "docx").
    // Falls back to the MIME subtype if the extension is missing.
    const ext = (file.originalname.split('.').pop() ?? '').toLowerCase();
    const fileType = ext || file.mimetype.split('/').pop() || 'bin';

    const resource = this.resourceRepo.create({
      courseId,
      title,
      url: result.secure_url,
      publicId: result.public_id,
      fileSize: file.size,
      fileType,
    });

    const saved = await this.resourceRepo.save(resource);

    // Increment downloadable resources count
    await this.courseRepo.increment({ id: courseId }, 'downloadableResources', 1);

    return saved;
  }

  async getCourseResources(courseId: string): Promise<CourseResource[]> {
    return this.resourceRepo.find({ where: { courseId }, order: { createdAt: 'ASC' } });
  }

  async deleteCourseResource(resourceId: string, userId: string): Promise<MessageResponse> {
    const resource = await this.resourceRepo.findOne({
      where: { id: resourceId },
      relations: ['course'],
    });
    if (!resource) throw new NotFoundException('Resource not found');
    this.assertIsInstructor(resource.course, userId);

    if (resource.publicId) {
      await this.s3Service.deleteFile(resource.publicId, 'raw');
    }

    await this.resourceRepo.remove(resource);
    await this.courseRepo.decrement({ id: resource.courseId }, 'downloadableResources', 1);

    return { success: true, message: 'Resource deleted' };
  }



  async submitReview(
    courseId: string,
    rating: number,
    comment: string | undefined,
    user: User,
  ): Promise<CourseReview> {
    if (rating < 1 || rating > 5) throw new BadRequestException('Rating must be between 1 and 5');

    const enrolled = await this.enrollmentRepo.findOne({ where: { courseId, userId: user.id } });
    if (!enrolled) throw new ForbiddenException('You must be enrolled to review this course');

    const existing = await this.reviewRepo.findOne({
      where: { courseId, userId: user.id },
    });

    let review: CourseReview;
    if (existing) {
      existing.rating = rating;
      existing.comment = comment;
      review = await this.reviewRepo.save(existing);
    } else {
      review = await this.reviewRepo.save(
        this.reviewRepo.create({ courseId, userId: user.id, rating, comment }),
      );
    }

    await this.recalculateCourseRating(courseId);
    return review;
  }

  async getCourseReviews(courseId: string): Promise<CourseReview[]> {
    return this.reviewRepo.find({
      where: { courseId },
      order: { createdAt: 'DESC' },
    });
  }

  // Returns the current user's review for a course, or null if the user has
  // never submitted one. Used by the in-course rating prompt to decide whether
  // to keep showing the modal.
  async getMyReviewForCourse(
    courseId: string,
    userId: string,
  ): Promise<CourseReview | null> {
    return this.reviewRepo.findOne({
      where: { courseId, userId },
    });
  }

  private async recalculateCourseRating(courseId: string): Promise<void> {
    const result = await this.reviewRepo
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'avg')
      .addSelect('COUNT(review.id)', 'count')
      .where('review.courseId = :courseId', { courseId })
      .getRawOne();

    await this.courseRepo.update(courseId, {
      rating: parseFloat(parseFloat(result.avg).toFixed(2)),
      ratingCount: parseInt(result.count),
    });
  }



  async reorderSections(courseId: string, orderedIds: string[], userId: string): Promise<MessageResponse> {
    const course = await this.findCourseOrFail(courseId);
    this.assertIsInstructor(course, userId);

    await Promise.all(
      orderedIds.map((id, index) => this.sectionRepo.update(id, { order: index + 1 })),
    );
    return { success: true, message: 'Sections reordered' };
  }

  async reorderLectures(sectionId: string, orderedIds: string[], userId: string): Promise<MessageResponse> {
    const section = await this.sectionRepo.findOne({
      where: { id: sectionId },
      relations: ['course'],
    });
    if (!section) throw new NotFoundException('Section not found');
    this.assertIsInstructor(section.course, userId);

    await Promise.all(
      orderedIds.map((id, index) => this.lectureRepo.update(id, { order: index + 1 })),
    );
    return { success: true, message: 'Lectures reordered' };
  }



  async getCreatorDashboard(creatorId: string): Promise<{
    totalStudents: number;
    totalEarnings: number;
    totalCourses: number;
    totalLiveSessions: number;
  }> {
    const courses = await this.courseRepo.find({ where: { instructorId: creatorId } });
    const courseIds = courses.map((c) => c.id);

    const totalStudents = courses.reduce((acc, c) => acc + c.enrolledCount, 0);
    const totalCourses = courses.length;

    // Total earnings from order items
    let totalEarnings = 0;
    if (courseIds.length > 0) {
      const result = await this.courseRepo.manager
        .createQueryBuilder()
        .select('SUM(oi.price_paid)', 'total')
        .from('order_items', 'oi')
        .innerJoin('orders', 'o', 'o.id = oi.order_id')
        .where('oi.course_id IN (:...courseIds)', { courseIds })
        .andWhere("o.status = 'completed'")
        .getRawOne();
      totalEarnings = parseFloat(result?.total ?? '0');
    }

    // Live sessions count
    const totalLiveSessions = await this.courseRepo.manager
      .createQueryBuilder()
      .select('COUNT(*)', 'count')
      .from('live_sessions', 'ls')
      .where('ls.host_id = :creatorId', { creatorId })
      .getRawOne()
      .then((r) => parseInt(r?.count ?? '0'));

    return { totalStudents, totalEarnings, totalCourses, totalLiveSessions };
  }

  async getCreatorEarningsChart(
    creatorId: string,
    period: 'week' | 'month' | 'year',
  ): Promise<{ date: string; amount: number }[]> {
    const courses = await this.courseRepo.find({ where: { instructorId: creatorId } });
    const courseIds = courses.map((c) => c.id);
    if (!courseIds.length) return [];

    const now = new Date();
    let startDate: Date;
    let groupFormat: string;

    if (period === 'week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      groupFormat = 'YYYY-MM-DD';
    } else if (period === 'month') {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      groupFormat = 'YYYY-MM-DD';
    } else {
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      groupFormat = 'YYYY-MM';
    }

    const rows = await this.courseRepo.manager
      .createQueryBuilder()
      .select(`TO_CHAR(o.created_at, '${groupFormat}')`, 'date')
      .addSelect('SUM(oi.price_paid)', 'amount')
      .from('order_items', 'oi')
      .innerJoin('orders', 'o', 'o.id = oi.order_id')
      .where('oi.course_id IN (:...courseIds)', { courseIds })
      .andWhere("o.status = 'completed'")
      .andWhere('o.created_at >= :startDate', { startDate })
      .groupBy(`TO_CHAR(o.created_at, '${groupFormat}')`)
      .orderBy('date', 'ASC')
      .getRawMany();

    return rows.map((r) => ({ date: r.date, amount: parseFloat(r.amount ?? '0') }));
  }

  async getRecentEnrollments(creatorId: string, limit = 10): Promise<CourseEnrollment[]> {
    const courses = await this.courseRepo.find({ where: { instructorId: creatorId } });
    const courseIds = courses.map((c) => c.id);
    if (!courseIds.length) return [];

    return this.enrollmentRepo
      .createQueryBuilder('enrollment')
      .leftJoinAndSelect('enrollment.user', 'user')
      .leftJoinAndSelect('user.profile', 'profile')
      .leftJoinAndSelect('enrollment.course', 'course')
      .where('enrollment.courseId IN (:...courseIds)', { courseIds })
      .orderBy('enrollment.enrolledAt', 'DESC')
      .take(limit)
      .getMany();
  }

  async getTopCourses(creatorId: string, limit = 5): Promise<Course[]> {
    return this.courseRepo.find({
      where: { instructorId: creatorId },
      order: { enrolledCount: 'DESC' },
      take: limit,
    });
  }

  async getCreatorPublicProfile(userId: string): Promise<{
    user: User;
    totalStudents: number;
    totalCourses: number;
    avgRating: number;
    courses: Course[];
  }> {
    const user = await this.courseRepo.manager
      .getRepository(User)
      .findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Creator not found');

    const courses = await this.courseRepo.find({
      where: { instructorId: userId, status: CourseStatus.PUBLISHED },
      order: { enrolledCount: 'DESC' },
    });

    const totalStudents = courses.reduce((acc, c) => acc + c.enrolledCount, 0);
    const avgRating =
      courses.length > 0
        ? courses.reduce((acc, c) => acc + Number(c.rating), 0) / courses.length
        : 0;

    return {
      user,
      totalStudents,
      totalCourses: courses.length,
      avgRating: parseFloat(avgRating.toFixed(2)),
      courses,
    };
  }

  // ─── Learner Stats ────────────────────────────────────────────────────────────
  // Powers the Overview Stats cards on the student dashboard:
  // Courses Completed, Courses Ongoing, Certificates Earned, Hours Learned

  async getLearnerStats(userId: string): Promise<{
    coursesCompleted: number;
    coursesOngoing: number;
    certificatesEarned: number;
    hoursLearned: number;
  }> {
    // Load all enrollments for this user, with course + sections + lectures
    const enrollments = await this.enrollmentRepo.find({
      where: { userId },
      relations: ['course', 'course.sections', 'course.sections.lectures'],
    });

    if (!enrollments.length) {
      return { coursesCompleted: 0, coursesOngoing: 0, certificatesEarned: 0, hoursLearned: 0 };
    }

    // Load all progress records for this user in one query
    const allProgress = await this.progressRepo.find({ where: { userId } });
    const completedLectureIds = new Set(allProgress.map((p) => p.lectureId));

    let coursesCompleted = 0;
    let coursesOngoing = 0;
    let certificatesEarned = 0;
    let totalSecondsLearned = 0;

    for (const enrollment of enrollments) {
      const course = enrollment.course;
      if (!course) continue;

      // Collect all lecture IDs and their durations for this course
      const allLectures = (course.sections ?? []).flatMap((s) => s.lectures ?? []);
      const totalLectures = allLectures.length;

      if (totalLectures === 0) continue;

      // Count how many lectures the user completed in this course
      const completedInCourse = allLectures.filter((l) =>
        completedLectureIds.has(l.id),
      ).length;

      // Sum duration of completed lectures
      allLectures
        .filter((l) => completedLectureIds.has(l.id))
        .forEach((l) => { totalSecondsLearned += l.durationSeconds ?? 0; });

      if (completedInCourse === totalLectures) {
        coursesCompleted++;
      } else if (completedInCourse > 0) {
        coursesOngoing++;
      } else {
        // Enrolled but not started — still counts as ongoing
        coursesOngoing++;
      }

      // Certificate is issued when enrollment.certificateUrl is set
      if (enrollment.certificateUrl) {
        certificatesEarned++;
      }
    }

    const hoursLearned = parseFloat((totalSecondsLearned / 3600).toFixed(1));

    return { coursesCompleted, coursesOngoing, certificatesEarned, hoursLearned };
  }

  // ─── Certificates ─────────────────────────────────────────────────────────────
  // Powers the "My Certificates" page on the learner dashboard.
  // Returns one row per course the user has completed (certificateUrl is set).

  async getMyCertificates(userId: string): Promise<Array<{
    enrollmentId: string;
    courseId: string;
    courseTitle: string;
    courseThumbnailUrl?: string;
    creatorName?: string;
    certificateUrl: string;
    completedAt: Date;
  }>> {
    // Pull every enrollment for this user that already has a certificate URL.
    // certificateUrl is set in markLectureComplete the moment all lectures
    // are done, so its presence is the source of truth for "completed".
    const enrollments = await this.enrollmentRepo.find({
      where: { userId },
      relations: ['course', 'course.instructor', 'course.instructor.profile'],
      order: { enrolledAt: 'DESC' },
    });

    const completed = enrollments.filter((e) => !!e.certificateUrl);
    if (!completed.length) return [];

    // Look up the latest progress record per course in one query so we can
    // surface the actual completion date instead of just enrolledAt.
    const courseIds = completed.map((e) => e.courseId);
    const latestProgress = await this.progressRepo
      .createQueryBuilder('p')
      .select('p.courseId', 'courseId')
      .addSelect('MAX(p.completedAt)', 'completedAt')
      .where('p.userId = :userId', { userId })
      .andWhere('p.courseId IN (:...courseIds)', { courseIds })
      .groupBy('p.courseId')
      .getRawMany<{ courseId: string; completedAt: Date }>();

    const completedAtByCourse = new Map(
      latestProgress.map((p) => [p.courseId, p.completedAt]),
    );

    return completed.map((e) => {
      const profile = e.course?.instructor?.profile;
      const creatorName = profile
        ? `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || undefined
        : undefined;

      return {
        enrollmentId: e.id,
        courseId: e.courseId,
        courseTitle: e.course?.title ?? 'Untitled course',
        courseThumbnailUrl: e.course?.thumbnailUrl,
        creatorName,
        certificateUrl: e.certificateUrl!,
        completedAt: completedAtByCourse.get(e.courseId) ?? e.enrolledAt,
      };
    });
  }
}