import { InputType, Field, Int, ObjectType } from '@nestjs/graphql';
import { IsString, IsNotEmpty, MaxLength, IsOptional } from 'class-validator';
import { Post } from '../entities/post.entity';
import { PostComment } from '../entities/post-comment.entity';

@InputType()
export class CreatePostInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  courseId?: string;
}

@InputType()
export class EditPostInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  postId!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body!: string;
}

@InputType()
export class AddCommentInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  postId!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  body!: string;

  /**
   * Optional — set when this comment is a reply to another comment.
   * The parent must belong to the same post or the request is rejected.
   */
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  parentId?: string;
}

@ObjectType()
export class PaginatedPostsResponse {
  @Field(() => [Post])
  posts!: Post[];

  @Field(() => Int)
  total!: number;

  @Field(() => Int)
  page!: number;

  @Field(() => Int)
  totalPages!: number;

  @Field()
  hasNextPage!: boolean;
}

@ObjectType()
export class PaginatedCommentsResponse {
  @Field(() => [PostComment])
  comments!: PostComment[];

  @Field(() => Int)
  total!: number;
}