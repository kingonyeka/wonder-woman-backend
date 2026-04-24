import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToOne, JoinColumn, OneToMany, ManyToMany, JoinTable, Index,
} from 'typeorm';
import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { FaqCategory } from './faq-category.entity';
import { HelpArticleStep } from './help-article-step.entity';

/**
 * A structured help article — title, intro, ordered steps (each optionally
 * with an image), an optional "Pro Tip" callout, and helpful/unhelpful
 * counters powered by markArticleHelpful().
 *
 * Designed to match the article detail screen: see ArticleDetail.tsx.
 * FAQs (question/answer pairs) live in the Faq entity and are unaffected.
 */
@ObjectType()
@Entity('help_articles')
export class HelpArticle {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column({ unique: true })
  @Index()
  slug!: string;

  @Field()
  @Column()
  title!: string;

  @Field({ nullable: true })
  @Column({ type: 'text', nullable: true })
  intro?: string;

  // Optional callout block at the bottom of the article body.
  @Field({ nullable: true })
  @Column({ nullable: true })
  proTipTitle?: string;

  @Field({ nullable: true })
  @Column({ type: 'text', nullable: true })
  proTipBody?: string;

  // Counters maintained by markArticleHelpful().
  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  helpfulCount!: number;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  unhelpfulCount!: number;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  sortOrder!: number;

  @Column({ nullable: true })
  categoryId?: string;

  @Field(() => FaqCategory, { nullable: true })
  @ManyToOne(() => FaqCategory, { eager: true, nullable: true, onDelete: 'SET NULL' })
  @JoinColumn()
  category?: FaqCategory;

  @Field(() => [HelpArticleStep], { nullable: true })
  @OneToMany(() => HelpArticleStep, (s) => s.article, {
    cascade: true,
    eager: true,
  })
  steps!: HelpArticleStep[];

  // Self-referential many-to-many for the "Related articles" sidebar.
  @Field(() => [HelpArticle], { nullable: true })
  @ManyToMany(() => HelpArticle)
  @JoinTable({
    name: 'help_article_related',
    joinColumn: { name: 'articleId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'relatedArticleId', referencedColumnName: 'id' },
  })
  relatedArticles?: HelpArticle[];

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;
}