import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import {
  Field,
  ID,
  Int,
  Float,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';
import { CourseCategory } from './course-category.entity';
import { CourseSection } from './course-section.entity';
import { CourseEnrollment } from './course-enrollment.entity';

export enum CourseStatus {
  DRAFT     = 'draft',      
  PUBLISHED = 'published', 
  ARCHIVED  = 'archived',  
}

registerEnumType(CourseStatus, { name: 'CourseStatus' });

@ObjectType()
@Entity('courses')
export class Course {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // e.g. "Lighting 101 for Creators Part One" (Image 1, Image 7)
  @Field()
  @Column()
  title!: string;

  // Slug for URLs e.g. "lighting-101-for-creators-part-one"
  @Field()
  @Column({ unique: true })
  slug!: string;

  // "About this Course" section (Image 7)
  @Field({ nullable: true })
  @Column({ nullable: true, type: 'text' })
  description?: string;

  // Cloudinary thumbnail — shown on course cards (Image 1) and detail page (Image 7)
  @Field({ nullable: true })
  @Column({ nullable: true })
  thumbnailUrl?: string;

  @Column({ nullable: true })
  thumbnailPublicId?: string;

  // Mux promo video — plays on hover over card (play button in Image 1)
  @Field({ nullable: true })
  @Column({ nullable: true })
  promoVideoPlaybackId?: string;

  @Column({ nullable: true })
  promoVideoAssetId?: string;

  // ─── Pricing (Image 1, Image 7) ───────────────────────────────────────────────

  // Current price — 0 means free
  @Field(() => Float)
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  price!: number;

  // Original price before discount — shown crossed out (Image 7: $46.00)
  @Field(() => Float, { nullable: true })
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  originalPrice?: number;

  // "Limited time offer" badge (Image 7)
  @Field()
  @Column({ default: false })
  isLimitedTimeOffer!: boolean;

  // Convenience — free if price is 0
  @Field()
  get isFree(): boolean {
    return Number(this.price) === 0;
  }

  // ─── Course includes (Image 7 right panel) ────────────────────────────────────

  // "35 hours long video" — total video duration in seconds
  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  totalDurationSeconds!: number;

  // "8 Downloadable resources"
  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  downloadableResources!: number;

  // "Certificate of completion"
  @Field()
  @Column({ default: true })
  hasCertificate!: boolean;

  // "Lifetime access"
  @Field()
  @Column({ default: true })
  hasLifetimeAccess!: boolean;

  // "Access on mobile and desktop"
  @Field()
  @Column({ default: true })
  hasMobileAccess!: boolean;

  // ─── Stats ────────────────────────────────────────────────────────────────────

  // "3456 enrolled" (Image 7), "1287 enrolled" (Image 6 cart)
  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  enrolledCount!: number;

  // "4.8" rating (Image 1, Image 7)
  @Field(() => Float)
  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating!: number;

  // "1.2k" rating count (Image 1)
  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  ratingCount!: number;

  // ─── Status ───────────────────────────────────────────────────────────────────

  @Field(() => CourseStatus)
  @Column({ type: 'varchar', default: CourseStatus.DRAFT })
  status!: CourseStatus;

  // ─── Relations ────────────────────────────────────────────────────────────────

  // The creator who built this course (Image 1: "John Doe, Instructor")
  @Field(() => User)
  @ManyToOne(() => User, { eager: true, onDelete: 'SET NULL' })
  @JoinColumn()
  instructor!: User;

  @Column({ nullable: true })
  instructorId!: string;

  // "Design", "Monetizing", "Social media" (Image 1 category badge)
  @Field(() => CourseCategory, { nullable: true })
  @ManyToOne(() => CourseCategory, (cat) => cat.courses, {
    eager: true,
    nullable: true,
  })
  @JoinColumn()
  category?: CourseCategory;

  @Column({ nullable: true })
  categoryId?: string;

  // Course content sections (Image 7: Editing Fundamentals, Design Principles...)
  @Field(() => [CourseSection], { nullable: true })
  @OneToMany(() => CourseSection, (s) => s.course, {
    cascade: true,
    eager: true,
  })
  sections!: CourseSection[];

  @OneToMany(() => CourseEnrollment, (e) => e.course)
  enrollments!: CourseEnrollment[];

  // ─── Timestamps ───────────────────────────────────────────────────────────────

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;

  @Field({ nullable: true })
  @DeleteDateColumn()
  deletedAt?: Date;

  // ─── Computed ─────────────────────────────────────────────────────────────────

  // "35.40 hours" (Image 1 card, Image 6 cart)
  @Field(() => String)
  get durationLabel(): string {
    const hours = (this.totalDurationSeconds / 3600).toFixed(2);
    return `${hours} hours`;
  }

  // Total lecture count across all sections — "27 lectures" (Image 6)
  @Field(() => Int)
  get totalLectures(): number {
    return this.sections?.reduce(
      (acc, s) => acc + (s.lectures?.length ?? 0),
      0,
    ) ?? 0;
  }
}
