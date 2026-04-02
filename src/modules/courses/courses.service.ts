import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';

import { Course, CourseStatus } from './entities/course.entity';
import { CourseCategory } from './entities/course-category.entity';
import { CourseSection } from './entities/course-section.entity';
import { CourseLecture } from './entities/course-lecture.entity';
import { CourseEnrollment } from './entities/course-enrollment.entity';
import {
  CreateCourseInput,
  UpdateCourseInput,
  CreateSectionInput,
  CreateLectureInput,
  CourseFilterInput,
  PaginatedCoursesResponse,
  MuxUploadResponse,
} from './dto/course.dto';

import { User, UserRole } from '../users/entities/user.entity';
import { MuxService } from '../../infrastructure/mux/mux.service';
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

    private muxService: MuxService,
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
   * getMuxUploadUrl — creator gets a Mux direct upload URL to upload
   * a lecture video. After upload, Mux calls a webhook and we store
   * the assetId/playbackId on the lecture.
   */
  async getMuxUploadUrl(): Promise<MuxUploadResponse> {
    return this.muxService.createDirectUpload();
  }

  async setLectureVideo(
    lectureId: string,
    muxAssetId: string,
    muxPlaybackId: string,
    durationSeconds: number,
    userId: string,
  ): Promise<CourseLecture> {
    const lecture = await this.lectureRepo.findOne({
      where: { id: lectureId },
      relations: ['section', 'section.course'],
    });
    if (!lecture) throw new NotFoundException('Lecture not found');
    this.assertIsInstructor(lecture.section.course, userId);

    lecture.muxAssetId = muxAssetId;
    lecture.muxPlaybackId = muxPlaybackId;
    lecture.durationSeconds = durationSeconds;

    return this.lectureRepo.save(lecture);
  }

  async deleteLecture(lectureId: string, userId: string): Promise<MessageResponse> {
    const lecture = await this.lectureRepo.findOne({
      where: { id: lectureId },
      relations: ['section', 'section.course'],
    });
    if (!lecture) throw new NotFoundException('Lecture not found');
    this.assertIsInstructor(lecture.section.course, userId);

    if (lecture.muxAssetId) {
      await this.muxService.deleteVideo(lecture.muxAssetId);
    }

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
}
