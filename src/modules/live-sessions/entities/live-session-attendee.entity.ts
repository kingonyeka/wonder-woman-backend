import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { Field, ID, ObjectType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';
import { LiveSession } from './live-session.entity';

@ObjectType()
@Entity('live_session_attendees')
@Unique(['sessionId', 'userId']) // one registration per user per session
export class LiveSessionAttendee {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field(() => LiveSession)
  @ManyToOne(() => LiveSession, (s) => s.attendees, { onDelete: 'CASCADE' })
  @JoinColumn()
  session!: LiveSession;

  @Column()
  sessionId!: string;

  @Field(() => User)
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn()
  user!: User;

  @Column()
  userId!: string;

  // Whether the user actually joined (vs just registered)
  @Field()
  @Column({ default: false })
  attended!: boolean;

  @Field()
  @CreateDateColumn()
  registeredAt!: Date;
}