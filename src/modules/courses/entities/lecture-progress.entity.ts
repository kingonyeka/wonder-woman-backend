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
import { CourseLecture } from './course-lecture.entity';
import { Course } from './course.entity';

@ObjectType()
@Entity('lecture_progress')
@Unique(['userId', 'lectureId'])
export class LectureProgress {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user!: User;

  @Field(() => String)
  @Column()
  lectureId!: string;

  @ManyToOne(() => CourseLecture, { onDelete: 'CASCADE', eager: true })
  @JoinColumn()
  lecture!: CourseLecture;

  @Column()
  courseId!: string;

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn()
  course!: Course;

  @Field()
  @CreateDateColumn()
  completedAt!: Date;
}
