import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { CourseSection } from './course-section.entity';

// Image 7: lectures show type "Video" or "Reading"
export enum LectureType {
  VIDEO    = 'video',
  READING  = 'reading',
  QUIZ     = 'quiz',
}

registerEnumType(LectureType, { name: 'LectureType' });

@ObjectType()
@Entity('course_lectures')
export class CourseLecture {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // e.g. "Introduction to lighting", "Understanding White Balance" (Image 7)
  @Field()
  @Column()
  title!: string;

  @Field(() => LectureType)
  @Column({ type: 'varchar', default: LectureType.VIDEO })
  type!: LectureType;

  // Duration in seconds — displayed as "26 mins" or "1.26 hours" (Image 7)
  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  durationSeconds!: number;

  // Display order within the section
  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  order!: number;

  // Whether non-enrolled users can preview this lecture
  @Field()
  @Column({ default: false })
  isPreview!: boolean;

  // ─── Mux video fields (for VIDEO type lectures) ───────────────────────────────
  @Column({ nullable: true })
  muxAssetId?: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  muxPlaybackId?: string;

  // ─── Reading content (for READING type lectures) ──────────────────────────────
  @Field({ nullable: true })
  @Column({ nullable: true, type: 'text' })
  content?: string;

  @ManyToOne(() => CourseSection, (section) => section.lectures, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  section!: CourseSection;

  @Column()
  sectionId!: string;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;

  // ─── Computed ─────────────────────────────────────────────────────────────────

  // Returns "26 mins" or "1.26 hours" matching Image 7 display format
  @Field(() => String)
  get durationLabel(): string {
    const minutes = Math.round(this.durationSeconds / 60);
    if (minutes < 60) return `${minutes} mins`;
    const hours = (minutes / 60).toFixed(2);
    return `${hours} hours`;
  }

  // HLS playback URL built from muxPlaybackId
  @Field(() => String, { nullable: true })
  get playbackUrl(): string | undefined {
    if (!this.muxPlaybackId) return undefined;
    return `https://stream.mux.com/${this.muxPlaybackId}.m3u8`;
  }
}
