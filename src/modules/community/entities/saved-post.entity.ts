import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn, Unique, Index,
} from 'typeorm';
import { Field, ID, ObjectType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';
import { Post } from './post.entity';

@ObjectType()
@Entity('saved_posts')
@Unique(['userId', 'postId'])
@Index(['userId'])
export class SavedPost {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user!: User;

  @Column()
  postId!: string;

  @Field(() => Post)
  @ManyToOne(() => Post, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn()
  post!: Post;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;
}