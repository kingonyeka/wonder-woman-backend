import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import { Post } from './entities/post.entity';
import { PostLike } from './entities/post-like.entity';
import { PostComment } from './entities/post-comment.entity';
import { Follow } from './entities/follow.entity';
import { SavedPost } from './entities/saved-post.entity';
import {
  CreatePostInput, EditPostInput, AddCommentInput,
  PaginatedPostsResponse, PaginatedCommentsResponse,
} from './dto/community.dto';

import { User } from '../users/entities/user.entity';
import { UserProfile } from '../users/entities/user-profile.entity';
import { S3Service } from '../../infrastructure/s3/s3.service';
import { NotificationService } from '../notifications/notification.service';
import { NotificationType } from '../notifications/entities/notification.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';

@Injectable()
export class CommunityService {
  constructor(
    @InjectRepository(Post)
    private postRepo: Repository<Post>,

    @InjectRepository(PostLike)
    private likeRepo: Repository<PostLike>,

    @InjectRepository(PostComment)
    private commentRepo: Repository<PostComment>,

    @InjectRepository(Follow)
    private followRepo: Repository<Follow>,

    @InjectRepository(SavedPost)
    private savedPostRepo: Repository<SavedPost>,

    @InjectRepository(UserProfile)
    private profileRepo: Repository<UserProfile>,

    private s3Service: S3Service,
    private notificationService: NotificationService,
  ) {}

  // ─── Feed ─────────────────────────────────────────────────────────────────────

  async getFeed(page: number, limit: number, courseId?: string): Promise<PaginatedPostsResponse> {
    const skip = (page - 1) * limit;
    const where = courseId ? { courseId } : {};
    const [posts, total] = await this.postRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });
    return {
      posts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
    };
  }

  async getPost(postId: string): Promise<Post> {
    const post = await this.postRepo.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  // ─── Posts ────────────────────────────────────────────────────────────────────

  async createPost(input: CreatePostInput, author: User): Promise<Post> {
    const post = await this.postRepo.save(
      this.postRepo.create({
        body: input.body,
        author,
        authorId: author.id,
        courseId: input.courseId,
      }),
    );

    // Parse and notify @mentioned users
    await this.notifyMentions(input.body, author, post.id);

    return post;
  }

  async editPost(input: EditPostInput, userId: string): Promise<Post> {
    const post = await this.postRepo.findOne({ where: { id: input.postId } });
    if (!post) throw new NotFoundException('Post not found');
    if (post.authorId !== userId) throw new ForbiddenException('Not your post');

    post.body = input.body;
    const saved = await this.postRepo.save(post);

    await this.notifyMentions(input.body, { id: userId } as User, post.id);

    return saved;
  }

  async deletePost(postId: string, userId: string): Promise<MessageResponse> {
    const post = await this.postRepo.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');
    if (post.authorId !== userId) throw new ForbiddenException('Not your post');

    if (post.mediaPublicId) {
      const rt = post.mediaType === 'video' ? 'video' : 'image';
      await this.s3Service.deleteFile(post.mediaPublicId, rt).catch(() => null);
    }

    await this.postRepo.remove(post);
    return { success: true, message: 'Post deleted' };
  }

  async uploadPostMedia(
    postId: string,
    file: Express.Multer.File,
    userId: string,
  ): Promise<Post> {
    const post = await this.postRepo.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');
    if (post.authorId !== userId) throw new ForbiddenException('Not your post');

    if (post.mediaPublicId) {
      const rt = post.mediaType === 'video' ? 'video' : 'image';
      await this.s3Service.deleteFile(post.mediaPublicId, rt).catch(() => null);
    }

    const isVideo = file.mimetype.startsWith('video/');
    let result: any;

    if (isVideo) {
      result = await this.s3Service.uploadPromoVideo(file);
    } else {
      result = await this.s3Service.uploadCourseThumbnail(file);
    }

    post.mediaUrl = result.secure_url;
    post.mediaPublicId = result.public_id;
    post.mediaType = isVideo ? 'video' : 'image';

    return this.postRepo.save(post);
  }

  // ─── Likes ────────────────────────────────────────────────────────────────────

  async likePost(postId: string, userId: string): Promise<MessageResponse> {
    const post = await this.postRepo.findOne({
      where: { id: postId },
      relations: ['author'],
    });
    if (!post) throw new NotFoundException('Post not found');

    const existing = await this.likeRepo.findOne({ where: { postId, userId } });
    if (existing) throw new ConflictException('Already liked');

    await this.likeRepo.save(this.likeRepo.create({ postId, userId }));
    await this.postRepo.increment({ id: postId }, 'likeCount', 1);

    // Notify the post's author (unless self-like)
    if (post.authorId !== userId) {
      const actor = await this.profileRepo.findOne({ where: { user: { id: userId } } });
      const actorName = actor?.firstName
        ? `${actor.firstName} ${actor.lastName ?? ''}`.trim()
        : 'Someone';
      await this.notificationService
        .create(
          post.authorId,
          NotificationType.COMMUNITY_MENTION,
          'New like on your post',
          `${actorName} liked your post.`,
          { postId, actorId: userId },
        )
        .catch(() => null);
    }

    return { success: true, message: 'Post liked' };
  }

  async unlikePost(postId: string, userId: string): Promise<MessageResponse> {
    const like = await this.likeRepo.findOne({ where: { postId, userId } });
    if (!like) throw new NotFoundException('Like not found');

    await this.likeRepo.remove(like);
    await this.postRepo.decrement({ id: postId }, 'likeCount', 1);

    return { success: true, message: 'Post unliked' };
  }

  async isLikedByUser(postId: string, userId: string): Promise<boolean> {
    const like = await this.likeRepo.findOne({ where: { postId, userId } });
    return !!like;
  }

  // ─── Comments ─────────────────────────────────────────────────────────────────
  //
  // Supports nested replies via PostComment.parentId. The Post.commentCount
  // tracks ALL comments + replies for the badge in the feed; each comment
  // tracks its own direct-children replyCount for the inline "View N replies".

  async addComment(input: AddCommentInput, author: User): Promise<PostComment> {
    const post = await this.postRepo.findOne({
      where: { id: input.postId },
      relations: ['author'],
    });
    if (!post) throw new NotFoundException('Post not found');

    let parent: PostComment | null = null;
    if (input.parentId) {
      parent = await this.commentRepo.findOne({ where: { id: input.parentId } });
      if (!parent) throw new NotFoundException('Parent comment not found');
      if (parent.postId !== post.id) {
        throw new BadRequestException('Parent comment does not belong to this post');
      }
    }

    const comment = await this.commentRepo.save(
      this.commentRepo.create({
        body: input.body,
        post,
        postId: post.id,
        author,
        authorId: author.id,
        parentId: parent?.id,
      }),
    );

    // Bump the post's total comment count regardless of nesting depth.
    await this.postRepo.increment({ id: input.postId }, 'commentCount', 1);

    // Bump the parent's direct-children counter so the "View N replies"
    // badge updates without an extra round-trip.
    if (parent) {
      await this.commentRepo.increment({ id: parent.id }, 'replyCount', 1);
    }

    // Notify either the parent comment's author (for replies) or the post
    // author (for top-level comments). Skip if it's the actor themself.
    const targetUserId = parent ? parent.authorId : post.authorId;
    if (targetUserId !== author.id) {
      const actorName = author.profile?.firstName
        ? `${author.profile.firstName} ${author.profile.lastName ?? ''}`.trim()
        : 'Someone';
      const title = parent ? 'New reply to your comment' : 'New comment on your post';
      const body = parent
        ? `${actorName} replied to your comment.`
        : `${actorName} commented on your post.`;
      await this.notificationService
        .create(
          targetUserId,
          NotificationType.COMMUNITY_MENTION,
          title,
          body,
          {
            postId: post.id,
            commentId: comment.id,
            parentId: parent?.id ?? null,
            actorId: author.id,
          },
        )
        .catch(() => null);
    }

    // @mention notifications — separate from the author/parent notify above.
    await this.notifyMentions(input.body, author, post.id);

    return comment;
  }

  async deleteComment(commentId: string, userId: string): Promise<MessageResponse> {
    const comment = await this.commentRepo.findOne({ where: { id: commentId } });
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.authorId !== userId) throw new ForbiddenException('Not your comment');

    // Cascade FK on parentId removes the subtree, but we still need an
    // accurate count to keep post.commentCount honest.
    const descendantCount = await this.countDescendants(comment.id);
    const totalRemoved = 1 + descendantCount;

    if (comment.mediaPublicId) {
      const rt = comment.mediaType === 'video' ? 'video' : 'image';
      await this.s3Service.deleteFile(comment.mediaPublicId, rt).catch(() => null);
    }

    await this.commentRepo.remove(comment);
    await this.postRepo.decrement({ id: comment.postId }, 'commentCount', totalRemoved);

    if (comment.parentId) {
      await this.commentRepo.decrement({ id: comment.parentId }, 'replyCount', 1);
    }

    return { success: true, message: 'Comment deleted' };
  }

  /**
   * Recursively counts every descendant of a comment (replies, replies of
   * replies, …). Used by deleteComment to keep post.commentCount in sync.
   * Fine for typical thread depths — swap to a recursive CTE if threads
   * ever grow into the thousands.
   */
  private async countDescendants(commentId: string): Promise<number> {
    const direct = await this.commentRepo.find({
      where: { parentId: commentId },
      select: ['id'],
    });
    let total = direct.length;
    for (const c of direct) {
      total += await this.countDescendants(c.id);
    }
    return total;
  }

  /**
   * Top-level comments only (parentId IS NULL). Replies for any given
   * comment are loaded on demand via getReplies.
   */
  async getComments(postId: string, page: number, limit: number): Promise<PaginatedCommentsResponse> {
    const skip = (page - 1) * limit;
    const [comments, total] = await this.commentRepo.findAndCount({
      where: { postId, parentId: IsNull() },
      order: { createdAt: 'ASC' },
      skip,
      take: limit,
    });
    return { comments, total };
  }

  async getReplies(commentId: string, page: number, limit: number): Promise<PaginatedCommentsResponse> {
    const skip = (page - 1) * limit;
    const [comments, total] = await this.commentRepo.findAndCount({
      where: { parentId: commentId },
      order: { createdAt: 'ASC' },
      skip,
      take: limit,
    });
    return { comments, total };
  }

  /**
   * Attaches an image to a comment. Mirrors uploadPostMedia but capped at
   * 10MB (S3 default) and image-only — videos in nested threads are
   * out-of-scope for the discussion v1.
   */
  async uploadCommentMedia(
    commentId: string,
    file: Express.Multer.File,
    userId: string,
  ): Promise<PostComment> {
    const comment = await this.commentRepo.findOne({ where: { id: commentId } });
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.authorId !== userId) throw new ForbiddenException('Not your comment');

    if (comment.mediaPublicId) {
      const rt = comment.mediaType === 'video' ? 'video' : 'image';
      await this.s3Service.deleteFile(comment.mediaPublicId, rt).catch(() => null);
    }

    const result = await this.s3Service.uploadCourseThumbnail(file);

    comment.mediaUrl = result.secure_url;
    comment.mediaPublicId = result.public_id;
    comment.mediaType = 'image';

    return this.commentRepo.save(comment);
  }

  // ─── Follows ──────────────────────────────────────────────────────────────────

  async followCreator(followingId: string, followerId: string): Promise<MessageResponse> {
    if (followingId === followerId) throw new ForbiddenException('Cannot follow yourself');

    const existing = await this.followRepo.findOne({ where: { followerId, followingId } });
    if (existing) throw new ConflictException('Already following');

    await this.followRepo.save(this.followRepo.create({ followerId, followingId }));

    // Notify the followed user
    const actor = await this.profileRepo.findOne({ where: { user: { id: followerId } } });
    const actorName = actor?.firstName
      ? `${actor.firstName} ${actor.lastName ?? ''}`.trim()
      : 'Someone';
    await this.notificationService
      .create(
        followingId,
        NotificationType.COMMUNITY_MENTION,
        'New follower',
        `${actorName} started following you.`,
        { followerId },
      )
      .catch(() => null);

    return { success: true, message: 'Now following' };
  }

  async unfollowCreator(followingId: string, followerId: string): Promise<MessageResponse> {
    const follow = await this.followRepo.findOne({ where: { followerId, followingId } });
    if (!follow) throw new NotFoundException('Not following this user');

    await this.followRepo.remove(follow);
    return { success: true, message: 'Unfollowed' };
  }

  async getFollowers(userId: string): Promise<Follow[]> {
    return this.followRepo.find({ where: { followingId: userId }, order: { createdAt: 'DESC' } });
  }

  async getFollowing(userId: string): Promise<Follow[]> {
    return this.followRepo.find({ where: { followerId: userId }, order: { createdAt: 'DESC' } });
  }

  async isFollowing(followingId: string, followerId: string): Promise<boolean> {
    const f = await this.followRepo.findOne({ where: { followerId, followingId } });
    return !!f;
  }

  // ─── Saved Posts ──────────────────────────────────────────────────────────────

  async savePost(postId: string, userId: string): Promise<MessageResponse> {
    const post = await this.postRepo.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');

    const existing = await this.savedPostRepo.findOne({ where: { postId, userId } });
    if (existing) throw new ConflictException('Already saved');

    await this.savedPostRepo.save(this.savedPostRepo.create({ postId, userId }));
    return { success: true, message: 'Post saved' };
  }

  async unsavePost(postId: string, userId: string): Promise<MessageResponse> {
    const saved = await this.savedPostRepo.findOne({ where: { postId, userId } });
    if (!saved) throw new NotFoundException('Saved post not found');

    await this.savedPostRepo.remove(saved);
    return { success: true, message: 'Post unsaved' };
  }

  async isPostSaved(postId: string, userId: string): Promise<boolean> {
    const saved = await this.savedPostRepo.findOne({ where: { postId, userId } });
    return !!saved;
  }

  async getSavedPosts(userId: string, page: number, limit: number): Promise<PaginatedPostsResponse> {
    const skip = (page - 1) * limit;
    const [savedRows, total] = await this.savedPostRepo.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    const posts = savedRows.map((s) => s.post);

    return {
      posts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
    };
  }

  // ─── @mention parsing ─────────────────────────────────────────────────────────
  //
  // Resolves @firstname tokens to actual user IDs via UserProfile.firstName.
  // Simplified — a production app would use a dedicated @handle column.
  // Notifies the mentioned user (not the post author — that was the previous bug).
  // Never notifies the actor about their own mention.
  private async notifyMentions(body: string, actor: User, postId: string): Promise<void> {
    const mentions = body.match(/@(\w+)/g);
    if (!mentions) return;

    const handles = [...new Set(mentions.map((m) => m.slice(1).toLowerCase()))];
    const actorName = actor.profile?.firstName
      ? `${actor.profile.firstName} ${actor.profile.lastName ?? ''}`.trim()
      : 'Someone';

    for (const handle of handles) {
      // Look up the user by case-insensitive firstName match.
      // Join the owning User so we can read its id.
      const profile = await this.profileRepo
        .createQueryBuilder('profile')
        .leftJoinAndSelect('profile.user', 'user')
        .where('LOWER(profile.firstName) = :handle', { handle })
        .getOne();

      if (!profile?.user || profile.user.id === actor.id) continue;

      await this.notificationService
        .create(
          profile.user.id,
          NotificationType.COMMUNITY_MENTION,
          'You were mentioned',
          `${actorName} mentioned you in a post.`,
          { postId, actorId: actor.id },
        )
        .catch(() => null);
    }
  }
}