import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn,
} from 'typeorm';
import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { FaqCategory } from './faq-category.entity';

@ObjectType()
@Entity('faqs')
export class Faq {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column()
  question!: string;

  @Field()
  @Column({ type: 'text' })
  answer!: string;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  sortOrder!: number;

  @Column({ nullable: true })
  categoryId?: string;

  @Field(() => FaqCategory, { nullable: true })
  @ManyToOne(() => FaqCategory, (c) => c.faqs, { eager: true, nullable: true, onDelete: 'SET NULL' })
  @JoinColumn()
  category?: FaqCategory;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;
}
