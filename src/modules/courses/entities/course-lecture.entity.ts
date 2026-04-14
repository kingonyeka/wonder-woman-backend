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

  @Field()
  @Column()
  title!: string;

  @Field(() => LectureType)
  @Column({ type: 'varchar', default: LectureType.VIDEO })
  type!: LectureType;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  durationSeconds!: number;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  order!: number;

  @Field()
  @Column({ default: false })
  isPreview!: boolean;

  // ─── Video fields ─────────────────────────────────────────────────────────────

  /**
   * MediaConvert job ID — set when the upload is submitted, cleared once ready.
   * Used to show a "processing" spinner on the creator dashboard.
   */
  @Column({ nullable: true })
  mediaConvertJobId?: string;

  /**
   * Final HLS playback URL — set by the MediaConvert webhook when the job
   * completes. This is a full HTTPS .m3u8 URL on S3.
   *
   * Column kept as mux_playback_id in the DB so existing rows survive.
   * Rename it via migration when convenient:
   *   ALTER TABLE course_lectures RENAME COLUMN mux_playback_id TO playback_url;
   */
  @Field({ nullable: true })
  @Column({ name: 'mux_playback_id', nullable: true })
  playbackUrl?: string;

  /**
   * muxAssetId column is kept in the DB under its original name for existing
   * rows, but is no longer used in code. We store the MediaConvert job ID
   * instead (mediaConvertJobId above).
   *
   * @deprecated kept for DB backwards-compat only; do not read/write in code.
   */
  @Column({ name: 'mux_asset_id', nullable: true, select: false })
  _legacyMuxAssetId?: string;

  // ─── Reading content ──────────────────────────────────────────────────────────

  @Field({ nullable: true })
  @Column({ nullable: true, type: 'text' })
  content?: string;

  // ─── Relations ───────────────────────────────────────────────────────────────

  @ManyToOne(() => CourseSection, (section) => section.lectures, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  section!: CourseSection;

  @Column()
  sectionId!: string;

  // ─── Timestamps ──────────────────────────────────────────────────────────────

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;

  // ─── Computed ─────────────────────────────────────────────────────────────────

  @Field(() => String)
  get durationLabel(): string {
    const minutes = Math.round(this.durationSeconds / 60);
    if (minutes < 60) return `${minutes} mins`;
    const hours = (minutes / 60).toFixed(2);
    return `${hours} hours`;
  }

  /**
   * isProcessing — true while the MediaConvert job is running.
   * The frontend can show a spinner/badge on the lecture until this clears.
   */
  @Field(() => Boolean)
  get isProcessing(): boolean {
    return !!this.mediaConvertJobId && !this.playbackUrl;
  }
}
