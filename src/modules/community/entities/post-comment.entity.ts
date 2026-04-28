import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';
import { Post } from './post.entity';

@ObjectType()
@Entity('post_comments')
// Index used by getComments (top-level) and getReplies (children-of-X) lookups.
@Index(['postId', 'parentId', 'createdAt'])
export class PostComment {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column({ type: 'text' })
  body!: string;

  // ─── Media (image attachment) ─────────────────────────────────────────────
  // Mirrors the Post entity's media fields so the discussion composer can
  // attach images to comments and replies.

  @Field({ nullable: true })
  @Column({ nullable: true })
  mediaUrl?: string;

  @Column({ nullable: true })
  mediaPublicId?: string;

  @Field({ nullable: true })
  @Column({ nullable: true, type: 'varchar' })
  mediaType?: string; // 'image' | 'video'

  // ─── Self-relation (parent / replies) ─────────────────────────────────────
  // A null parentId means this is a top-level comment on the post.
  // ON DELETE CASCADE on the FK means deleting a parent removes its subtree
  // automatically — we still recompute post.commentCount in the service.

  @Field(() => String, { nullable: true })
  @Column({ nullable: true })
  parentId?: string;

  @ManyToOne(() => PostComment, (c) => c.replies, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'parentId' })
  parent?: PostComment;

  @OneToMany(() => PostComment, (c) => c.parent)
  replies!: PostComment[];

  /**
   * Direct-children count. Denormalised so the UI can show
   * "View N replies" without counting on every render.
   * Maintained by addComment / deleteComment in the service.
   */
  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  replyCount!: number;

  // ─── Post relation ────────────────────────────────────────────────────────

  @Column()
  postId!: string;

  @ManyToOne(() => Post, (p) => p.comments, { onDelete: 'CASCADE' })
  @JoinColumn()
  post!: Post;

  // ─── Author ───────────────────────────────────────────────────────────────

  @Column()
  authorId!: string;

  @Field(() => User)
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn()
  author!: User;

  // ─── Timestamps ───────────────────────────────────────────────────────────

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;
}