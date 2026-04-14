import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Field, ID, ObjectType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';



@ObjectType()
@Entity('notification_settings')
export class NotificationSettings {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string | undefined;

  /**
   * New courses — get notified when new learning content is released.
   * Default: true — users should know about new content by default.
   */
  @Field()
  @Column({ default: true })
  newCourses!: boolean;

  /**
   * Live session reminders — receive alerts before a scheduled live session starts.
   * Default: true — missing a live session is a bad experience, opt-out is better.
   */
  @Field()
  @Column({ default: true })
  liveSessionReminders!: boolean;

  /**
   * Community mentions — when someone tags you in a community discussion.
   * Default: true — mentions are direct and personal, users expect to be notified.
   */
  @Field()
  @Column({ default: true })
  communityMentions!: boolean;

  /**
   * Platform updates — new features and technical updates.
   * Default: false — this is marketing-adjacent, opt-in is more respectful.
   */
  @Field()
  @Column({ default: false })
  platformUpdates!: boolean;

  /**
   * Mobile app alerts — real-time push notifications on mobile device.
   * Default: false — push notifications are intrusive, should always be opt-in.
   */
  @Field()
  @Column({ default: false })
  mobileAppAlerts!: boolean;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;

  // ─── Relation ─────────────────────────────────────────────────────────────────

  /**
   * @JoinColumn here — notification_settings table holds the userId FK.
   * onDelete: CASCADE — if the user is hard-deleted, settings go too.
   */
  @OneToOne(() => User, (user) => user.notificationSettings, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: User | undefined;
}