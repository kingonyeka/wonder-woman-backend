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
import { Course } from './course.entity';

@ObjectType()
@Entity('course_enrollments')
@Unique(['courseId', 'userId']) // one enrollment per user per course
export class CourseEnrollment {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field(() => Course)
  @ManyToOne(() => Course, (course) => course.enrollments, {
    onDelete: 'CASCADE',
    eager: true,
  })
  @JoinColumn()
  course!: Course;

  @Column()
  courseId!: string;

  @Field(() => User)
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user!: User;

  @Column()
  userId!: string;

  // Whether access was granted via purchase or free enroll
  @Field()
  @Column({ default: false })
  isPaid!: boolean;

  // Certificate issued after completion
  @Field({ nullable: true })
  @Column({ nullable: true })
  certificateUrl?: string;

  @Field()
  @CreateDateColumn()
  enrolledAt!: Date;
}
