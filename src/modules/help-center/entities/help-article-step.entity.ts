import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { HelpArticle } from './help-article.entity';

/**
 * A single step inside a HelpArticle (e.g. "Step 1: Access the Live Dashboard").
 * Steps render in `sortOrder` ascending. `imageUrl` is optional — when present
 * the UI shows it inline beneath the body text.
 */
@ObjectType()
@Entity('help_article_steps')
@Index(['articleId', 'sortOrder'])
export class HelpArticleStep {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column()
  title!: string;

  @Field()
  @Column({ type: 'text' })
  body!: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  imageUrl?: string;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  sortOrder!: number;

  @Column()
  articleId!: string;

  @ManyToOne(() => HelpArticle, (a) => a.steps, { onDelete: 'CASCADE' })
  @JoinColumn()
  article!: HelpArticle;
}