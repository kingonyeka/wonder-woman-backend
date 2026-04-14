import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { Course } from './course.entity';

@ObjectType()
@Entity('course_resources')
export class CourseResource {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column()
  title!: string;

  @Field()
  @Column()
  url!: string;

  @Column({ nullable: true })
  publicId?: string;

  @Field(() => Int, { nullable: true })
  @Column({ type: 'int', nullable: true })
  fileSize?: number;

  @Field({ nullable: true })
  @Column({ nullable: true })
  fileType?: string;

  @Column()
  courseId!: string;

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn()
  course!: Course;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;
}
