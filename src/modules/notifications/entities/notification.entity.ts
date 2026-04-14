import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';
import GraphQLJSON from 'graphql-type-json';
import { User } from '../../users/entities/user.entity';

export enum NotificationType {
  ENROLLMENT        = 'enrollment',
  ORDER_COMPLETE    = 'order_complete',
  SESSION_START     = 'session_start',
  COMMUNITY_MENTION = 'community_mention',
  CERTIFICATE       = 'certificate',
  SYSTEM            = 'system',
}

registerEnumType(NotificationType, { name: 'NotificationType' });

@ObjectType()
@Entity('notifications')
export class Notification {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user!: User;

  @Field(() => NotificationType)
  @Column({ type: 'varchar' })
  type!: NotificationType;

  @Field()
  @Column()
  title!: string;

  @Field()
  @Column({ type: 'text' })
  body!: string;

  @Field()
  @Column({ default: false })
  isRead!: boolean;

  @Field(() => GraphQLJSON, { nullable: true })
  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;
}