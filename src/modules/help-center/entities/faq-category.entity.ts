import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, OneToMany,
} from 'typeorm';
import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { Faq } from './faq.entity';

@ObjectType()
@Entity('faq_categories')
export class FaqCategory {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column({ unique: true })
  name!: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  iconUrl?: string;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  sortOrder!: number;

  @Field(() => [Faq], { nullable: true })
  @OneToMany(() => Faq, (f) => f.category, { eager: false })
  faqs!: Faq[];

  @Field()
  @CreateDateColumn()
  createdAt!: Date;
}
