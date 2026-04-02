import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Field, ID, Float, ObjectType } from '@nestjs/graphql';
import { Course } from '../../courses/entities/course.entity';



@ObjectType()
@Entity('order_items')
export class OrderItem {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne('Order', 'items', { onDelete: 'CASCADE' })
  @JoinColumn()
  order!: any;

  @Column()
  orderId!: string;

  @Field(() => Course)
  @ManyToOne(() => Course, { eager: true, onDelete: 'SET NULL' })
  @JoinColumn()
  course!: Course;

  @Column({ nullable: true })
  courseId!: string;

 
  @Field(() => Float)
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  pricePaid!: number;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;
}