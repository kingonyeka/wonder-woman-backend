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

  // ─── Mux fields ──────────────────────────────────────────────────────────────

  // Internal — never exposed via GraphQL (streaming credential)
  @Column({ nullable: true })
  muxLiveStreamId?: string;

  // Internal — returned only via the streamKey query (creator only)
  @Column({ nullable: true })
  muxStreamKey?: string;

  // Exposed — used by the frontend to build the HLS player URL
  @Field({ nullable: true })
  @Column({ nullable: true })
  muxPlaybackId?: string;

  // Exposed — used to retrieve the recording after stream ends
  @Field({ nullable: true })
  @Column({ nullable: true })
  muxAssetId?: string;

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
  // Fix: NestJS GraphQL cannot infer return types from TypeScript getters.
  // You MUST pass an explicit type factory () => String to @Field()
  // otherwise it throws UndefinedTypeError at schema build time.

  @Field(() => String, { nullable: true })
  get playbackUrl(): string | undefined {
    if (!this.muxPlaybackId) return undefined;
    return `https://stream.mux.com/${this.muxPlaybackId}.m3u8`;
  }

  @Field(() => String, { nullable: true })
  get thumbnailFallback(): string | undefined {
    if (!this.muxPlaybackId) return undefined;
    return `https://image.mux.com/${this.muxPlaybackId}/thumbnail.jpg`;
  }
}