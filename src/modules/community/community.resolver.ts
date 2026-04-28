import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { CommunityService } from './community.service';
import { Post } from './entities/post.entity';
import { PostComment } from './entities/post-comment.entity';
import { Follow } from './entities/follow.entity';
import {
  CreatePostInput, EditPostInput, AddCommentInput,
  PaginatedPostsResponse, PaginatedCommentsResponse,
} from './dto/community.dto';

import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../auth/decorators/auth.decorators';
import { User } from '../users/entities/user.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';

@Resolver()
@UseGuards(JwtAuthGuard, RolesGuard)
export class CommunityResolver {
  constructor(private readonly communityService: CommunityService) {}

  // ─── Feed ─────────────────────────────────────────────────────────────────────

  @Query(() => PaginatedPostsResponse, { name: 'communityFeed' })
  getFeed(
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 20 }) limit: number,
    @Args('courseId', { type: () => String, nullable: true }) courseId?: string,
  ): Promise<PaginatedPostsResponse> {
    return this.communityService.getFeed(page, limit, courseId);
  }

  @Query(() => Post, { name: 'post' })
  getPost(@Args('postId') postId: string): Promise<Post> {
    return this.communityService.getPost(postId);
  }

  // ─── Post mutations ───────────────────────────────────────────────────────────

  @Mutation(() => Post)
  createPost(
    @Args('input') input: CreatePostInput,
    @CurrentUser() user: User,
  ): Promise<Post> {
    return this.communityService.createPost(input, user);
  }

  @Mutation(() => Post)
  editPost(
    @Args('input') input: EditPostInput,
    @CurrentUser() user: User,
  ): Promise<Post> {
    return this.communityService.editPost(input, user.id);
  }

  @Mutation(() => MessageResponse)
  deletePost(
    @Args('postId') postId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.communityService.deletePost(postId, user.id);
  }

  // ─── Likes ────────────────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse)
  likePost(
    @Args('postId') postId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.communityService.likePost(postId, user.id);
  }

  @Mutation(() => MessageResponse)
  unlikePost(
    @Args('postId') postId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.communityService.unlikePost(postId, user.id);
  }

  @Query(() => Boolean, { name: 'isPostLiked' })
  isPostLiked(
    @Args('postId') postId: string,
    @CurrentUser() user: User,
  ): Promise<boolean> {
    return this.communityService.isLikedByUser(postId, user.id);
  }

  // ─── Comments ─────────────────────────────────────────────────────────────────

  @Mutation(() => PostComment)
  addComment(
    @Args('input') input: AddCommentInput,
    @CurrentUser() user: User,
  ): Promise<PostComment> {
    return this.communityService.addComment(input, user);
  }

  @Mutation(() => MessageResponse)
  deleteComment(
    @Args('commentId') commentId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.communityService.deleteComment(commentId, user.id);
  }

  /**
   * Top-level comments on a post. Replies are fetched on demand
   * via the commentReplies query below.
   */
  @Query(() => PaginatedCommentsResponse, { name: 'comments' })
  getComments(
    @Args('postId') postId: string,
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 20 }) limit: number,
  ): Promise<PaginatedCommentsResponse> {
    return this.communityService.getComments(postId, page, limit);
  }

  /**
   * Direct replies of a single comment. Called when the user expands
   * "View N replies" in the discussion thread. Recursively callable —
   * each reply that itself has replyCount > 0 can be expanded the
   * same way.
   */
  @Query(() => PaginatedCommentsResponse, { name: 'commentReplies' })
  getReplies(
    @Args('commentId') commentId: string,
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 20 }) limit: number,
  ): Promise<PaginatedCommentsResponse> {
    return this.communityService.getReplies(commentId, page, limit);
  }

  // ─── Follows ──────────────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse)
  followCreator(
    @Args('creatorId') creatorId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.communityService.followCreator(creatorId, user.id);
  }

  @Mutation(() => MessageResponse)
  unfollowCreator(
    @Args('creatorId') creatorId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.communityService.unfollowCreator(creatorId, user.id);
  }

  @Query(() => [Follow], { name: 'followers' })
  getFollowers(@Args('userId') userId: string): Promise<Follow[]> {
    return this.communityService.getFollowers(userId);
  }

  @Query(() => [Follow], { name: 'following' })
  getFollowing(@Args('userId') userId: string): Promise<Follow[]> {
    return this.communityService.getFollowing(userId);
  }

  @Query(() => Boolean, { name: 'isFollowing' })
  isFollowing(
    @Args('creatorId') creatorId: string,
    @CurrentUser() user: User,
  ): Promise<boolean> {
    return this.communityService.isFollowing(creatorId, user.id);
  }

  // ─── Saved Posts ──────────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse)
  savePost(
    @Args('postId') postId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.communityService.savePost(postId, user.id);
  }

  @Mutation(() => MessageResponse)
  unsavePost(
    @Args('postId') postId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.communityService.unsavePost(postId, user.id);
  }

  @Query(() => Boolean, { name: 'isPostSaved' })
  isPostSaved(
    @Args('postId') postId: string,
    @CurrentUser() user: User,
  ): Promise<boolean> {
    return this.communityService.isPostSaved(postId, user.id);
  }

  @Query(() => PaginatedPostsResponse, { name: 'savedPosts' })
  getSavedPosts(
    @CurrentUser() user: User,
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 20 }) limit: number,
  ): Promise<PaginatedPostsResponse> {
    return this.communityService.getSavedPosts(user.id, page, limit);
  }
}