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
import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { Course } from './course.entity';
import { CourseLecture } from './course-lecture.entity';

@ObjectType()
@Entity('course_sections')
export class CourseSection {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // e.g. "Editing Fundamentals", "Design Principles" (Image 7)
  @Field()
  @Column()
  title!: string;

  // Display order within the course
  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  order!: number;

  @Field(() => Course)
  @ManyToOne(() => Course, (course) => course.sections, { onDelete: 'CASCADE' })
  @JoinColumn()
  course!: Course;

  @Column()
  courseId!: string;

  @Field(() => [CourseLecture], { nullable: true })
  @OneToMany(() => CourseLecture, (lecture) => lecture.section, {
    cascade: true,
    eager: true,
  })
  lectures!: CourseLecture[];

  // Computed — shown as "5 lectures" on section header (Image 7)
  @Field(() => Int)
  get lectureCount(): number {
    return this.lectures?.length ?? 0;
  }

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;
}
