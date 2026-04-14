import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, ManyToOne, OneToMany, JoinColumn,
} from 'typeorm';
import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';
import { PostComment } from './post-comment.entity';
import { PostLike } from './post-like.entity';

@ObjectType()
@Entity('posts')
export class Post {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column({ type: 'text' })
  body!: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  mediaUrl?: string;

  @Column({ nullable: true })
  mediaPublicId?: string;

  @Field({ nullable: true })
  @Column({ nullable: true, type: 'varchar' })
  mediaType?: string; // 'image' | 'video'

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  likeCount!: number;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  commentCount!: number;

  @Column()
  authorId!: string;

  @Field({ nullable: true })
  @Column({ nullable: true, type: 'varchar' })
  courseId?: string;

  @Field(() => User)
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn()
  author!: User;

  @OneToMany(() => PostLike, (l) => l.post)
  likes!: PostLike[];

  @Field(() => [PostComment], { nullable: true })
  @OneToMany(() => PostComment, (c) => c.post, { eager: false })
  comments!: PostComment[];

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;
}