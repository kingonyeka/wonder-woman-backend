import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { Course } from './course.entity';

@ObjectType()
@Entity('course_categories')
export class CourseCategory {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // e.g. "Design", "Monetizing", "Social media" (Image 1 category tags)
  @Field()
  @Column({ unique: true })
  name!: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  description?: string;

  // Cloudinary icon URL
  @Field({ nullable: true })
  @Column({ nullable: true })
  iconUrl?: string;

  @Column({ nullable: true })
  iconPublicId?: string;

  // Total courses in this category — shown on filter tabs (Image 1: 1024, 224, 800)
  @Field(() => Int)
  courseCount: number = 0;

  @OneToMany(() => Course, (course) => course.category)
  courses!: Course[];

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;
}
