import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';
import { LiveSessionAttendee } from './live-session-attendee.entity';
import { LiveSessionResource } from './live-session-resource.entity';

// ─── Status Enum ─────────────────────────────────────────────────────────────

export enum LiveSessionStatus {
  SCHEDULED = 'scheduled',
  LIVE      = 'live',
  ENDED     = 'ended',
  CANCELLED = 'cancelled',
}

registerEnumType(LiveSessionStatus, { name: 'LiveSessionStatus' });

// ─── Entity ──────────────────────────────────────────────────────────────────

@ObjectType()
@Entity('live_sessions')
export class LiveSession {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column()
  title!: string;

  @Field({ nullable: true })
  @Column({ nullable: true, type: 'text' })
  description?: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  thumbnailUrl?: string;

  @Column({ nullable: true })
  thumbnailPublicId?: string;

  @Field(() => LiveSessionStatus)
  @Column({ type: 'varchar', default: LiveSessionStatus.SCHEDULED })
  status!: LiveSessionStatus;

  @Field()
  @Column({ type: 'timestamptz' })
  scheduledAt!: Date;

  @Field({ nullable: true })
  @Column({ nullable: true, type: 'timestamptz' })
  startedAt?: Date;

  @Field({ nullable: true })
  @Column({ nullable: true, type: 'timestamptz' })
  endedAt?: Date;

  // ─── IVS fields ──────────────────────────────────────────────────────────────

  /**
   * IVS channel ARN — internal, never exposed via GraphQL.
   * Column name kept as mux_live_stream_id in DB so existing rows survive;
   * rename it in a migration whenever convenient.
   */
  @Column({ name: 'mux_live_stream_id', nullable: true })
  ivsChannelArn?: string;

  /**
   * RTMPS stream key value — returned to the creator only via streamKey query.
   * Column kept as mux_stream_key in DB.
   */
  @Column({ name: 'mux_stream_key', nullable: true })
  ivsStreamKey?: string;

  /**
   * RTMPS ingest endpoint (host part only, e.g. a1b2c3.global-contribute.live-video.net).
   * Stored in the old mux_playback_id column for now.
   */
  @Column({ name: 'mux_playback_id', nullable: true })
  ivsIngestEndpoint?: string;

  /**
   * Full IVS HLS playback URL — already a complete .m3u8 URL.
   * New column; add it via migration: ALTER TABLE live_sessions ADD COLUMN ivs_playback_url varchar;
   */
  @Column({ nullable: true })
  ivsPlaybackUrl?: string;

  /**
   * IVS stream-key ARN — needed when deleting the channel on cancel.
   */
  @Column({ nullable: true })
  ivsStreamKeyArn?: string;

  /**
   * S3 HLS recording URL set by the IVS recording webhook after the stream ends.
   * Replaces the old muxAssetId flow entirely.
   * New column: ALTER TABLE live_sessions ADD COLUMN recording_url varchar;
   */
  @Field({ nullable: true })
  @Column({ nullable: true })
  recordingUrl?: string;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  viewerCount!: number;

  // ─── Relations ───────────────────────────────────────────────────────────────

  @Field(() => User)
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn()
  host!: User;

  @Column()
  hostId!: string;

  @OneToMany(() => LiveSessionAttendee, (a) => a.session, { cascade: true })
  attendees!: LiveSessionAttendee[];

  @Field(() => [LiveSessionResource], { nullable: true })
  @OneToMany(() => LiveSessionResource, (r) => r.session, {
    cascade: true,
    eager: true,
  })
  resources!: LiveSessionResource[];

  // ─── Timestamps ──────────────────────────────────────────────────────────────

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;

  // ─── Computed fields ──────────────────────────────────────────────────────────

  /**
   * Live  → ivsPlaybackUrl (the IVS channel HLS URL).
   * Ended → recordingUrl   (S3 HLS recording URL), once recording is ready.
   * Both are already full .m3u8 URLs — no string construction needed.
   */
  @Field(() => String, { nullable: true })
  get playbackUrl(): string | undefined {
    if (this.status === LiveSessionStatus.ENDED && this.recordingUrl) {
      return this.recordingUrl;
    }
    return this.ivsPlaybackUrl ?? undefined;
  }

  /** Falls back gracefully; creators should upload a custom thumbnail. */
  @Field(() => String, { nullable: true })
  get thumbnailFallback(): string | undefined {
    return this.thumbnailUrl ?? undefined;
  }
}
