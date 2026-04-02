import {
  InputType,
  Field,
  ObjectType,
  Int,
  Float,
  PartialType,
} from '@nestjs/graphql';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsUUID,
  Min,
  MaxLength,
  IsInt,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Course } from '../entities/course.entity';

// ─── Create Course (Creator) ──────────────────────────────────────────────────

@InputType()
export class CreateCourseInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @Field(() => Float, { defaultValue: 0 })
  @IsNumber()
  @Min(0)
  price: number = 0;

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  originalPrice?: number;

  @Field({ defaultValue: false })
  @IsBoolean()
  isLimitedTimeOffer: boolean = false;

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  categoryId?: string;
}

// ─── Update Course ────────────────────────────────────────────────────────────

@InputType()
export class UpdateCourseInput extends PartialType(CreateCourseInput) {
  @Field()
  @IsUUID()
  id!: string;
}

// ─── Create Section ───────────────────────────────────────────────────────────

@InputType()
export class CreateSectionInput {
  @Field()
  @IsUUID()
  courseId!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @Field(() => Int, { defaultValue: 0 })
  @IsInt()
  @Min(0)
  order: number = 0;
}

// ─── Create Lecture ───────────────────────────────────────────────────────────

@InputType()
export class CreateLectureInput {
  @Field()
  @IsUUID()
  sectionId!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @Field({ defaultValue: 'video' })
  @IsString()
  type: string = 'video';

  @Field(() => Int, { defaultValue: 0 })
  @IsInt()
  @Min(0)
  durationSeconds: number = 0;

  @Field(() => Int, { defaultValue: 0 })
  @IsInt()
  @Min(0)
  order: number = 0;

  @Field({ defaultValue: false })
  @IsBoolean()
  isPreview: boolean = false;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  content?: string;
}

// ─── Course Filter / Search (Image 1) ────────────────────────────────────────

@InputType()
export class CourseFilterInput {
  @Field(() => Int, { defaultValue: 1 })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page: number = 1;

  @Field(() => Int, { defaultValue: 9 })
  @IsInt()
  @Min(1)
  @Max(50)
  @Type(() => Number)
  limit: number = 9;

  // Search bar — "Search courses by title or instructor..." (Image 1)
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  search?: string;

  // "Free course" / "Paid course" / null = All (Image 1 tabs)
  @Field({ nullable: true })
  @IsOptional()
  isFree?: boolean;

  // "All categories" dropdown (Image 1)
  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  // "Alphabetical" dropdown (Image 1)
  @Field({ defaultValue: 'createdAt' })
  @IsOptional()
  @IsString()
  sortBy: string = 'createdAt';

  @Field({ defaultValue: 'DESC' })
  @IsOptional()
  @IsString()
  sortOrder: string = 'DESC';
}

// ─── Paginated Courses Response ───────────────────────────────────────────────

@ObjectType()
export class PaginatedCoursesResponse {
  @Field(() => [Course])
  courses!: Course[];

  @Field(() => Int)
  total!: number;

  @Field(() => Int)
  page!: number;

  @Field(() => Int)
  totalPages!: number;

  @Field()
  hasNextPage!: boolean;

  // Filter tab counts (Image 1: All 1024, Free 224, Paid 800)
  @Field(() => Int)
  totalFree!: number;

  @Field(() => Int)
  totalPaid!: number;
}

// ─── Mux Direct Upload Response (for uploading lecture videos) ────────────────

@ObjectType()
export class MuxUploadResponse {
  @Field()
  uploadId!: string;

  @Field()
  uploadUrl!: string;
}
