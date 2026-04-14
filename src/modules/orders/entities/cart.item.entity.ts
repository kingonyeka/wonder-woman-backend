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
import { Course } from '../../courses/entities/course.entity';

@ObjectType()
@Entity('cart_items')
@Unique(['userId', 'courseId'])
export class CartItem {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field(() => User)
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user!: User;

  @Column()
  userId!: string;

  @Field(() => Course)
  @ManyToOne(() => Course, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn()
  course!: Course;

  @Field()
  @Column()
  courseId!: string;

  @Field()
  @CreateDateColumn()
  addedAt!: Date;
}