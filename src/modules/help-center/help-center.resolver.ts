import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { HelpCenterService } from './help-center.service';
import { Faq } from './entities/faq.entity';
import { FaqCategory } from './entities/faq-category.entity';
import { SupportTicket, TicketStatus } from './entities/support-ticket.entity';
import { HelpVideo } from './entities/help-video.entity';
import { HelpArticle } from './entities/help-article.entity';
import {
  SubmitTicketInput, ReplyToTicketInput,
  CreateFaqInput, CreateFaqCategoryInput,
  PaginatedTicketsResponse,
  CreateHelpArticleInput, MarkArticleHelpfulInput, PopularSearchTag,
} from './dto/help-center.dto';

import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import { User, UserRole } from '../users/entities/user.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';

@Resolver()
@UseGuards(JwtAuthGuard, RolesGuard)
export class HelpCenterResolver {
  constructor(private readonly helpCenterService: HelpCenterService) {}

  // ─── Public: FAQ ─────────────────────────────────────────────────────────────

  @Query(() => [Faq], { name: 'faqs' })
  getFaqs(
    @Args('categoryId', { nullable: true }) categoryId?: string,
  ): Promise<Faq[]> {
    return this.helpCenterService.getFaqs(categoryId);
  }

  @Query(() => [Faq], { name: 'searchFaqs' })
  searchFaqs(
    @Args('query') query: string,
    @CurrentUser() user: User,
  ): Promise<Faq[]> {
    return this.helpCenterService.searchFaqs(query, user?.id);
  }

  @Query(() => [FaqCategory], { name: 'faqCategories' })
  getFaqCategories(): Promise<FaqCategory[]> {
    return this.helpCenterService.getFaqCategories();
  }

  // ─── Admin: FAQ management ────────────────────────────────────────────────────

  @Roles(UserRole.ADMIN)
  @Mutation(() => FaqCategory)
  createFaqCategory(@Args('input') input: CreateFaqCategoryInput): Promise<FaqCategory> {
    return this.helpCenterService.createFaqCategory(input);
  }

  @Roles(UserRole.ADMIN)
  @Mutation(() => Faq)
  createFaq(@Args('input') input: CreateFaqInput): Promise<Faq> {
    return this.helpCenterService.createFaq(input);
  }

  @Roles(UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  deleteFaq(@Args('faqId') faqId: string): Promise<MessageResponse> {
    return this.helpCenterService.deleteFaq(faqId);
  }

  // ─── User: Support Tickets ────────────────────────────────────────────────────

  @Mutation(() => SupportTicket)
  submitTicket(
    @Args('input') input: SubmitTicketInput,
    @CurrentUser() user: User,
  ): Promise<SupportTicket> {
    return this.helpCenterService.submitTicket(input, user);
  }

  @Query(() => PaginatedTicketsResponse, { name: 'myTickets' })
  getMyTickets(
    @CurrentUser() user: User,
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 10 }) limit: number,
  ): Promise<PaginatedTicketsResponse> {
    return this.helpCenterService.getMyTickets(user.id, page, limit);
  }

  @Query(() => SupportTicket, { name: 'myTicket' })
  getMyTicket(
    @Args('ticketId') ticketId: string,
    @CurrentUser() user: User,
  ): Promise<SupportTicket> {
    return this.helpCenterService.getMyTicket(ticketId, user.id);
  }

  // ─── Admin: Ticket management ────────────────────────────────────────────────

  @Roles(UserRole.ADMIN)
  @Query(() => PaginatedTicketsResponse, { name: 'allTickets' })
  getAllTickets(
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 20 }) limit: number,
    @Args('status', { nullable: true }) status?: TicketStatus,
  ): Promise<PaginatedTicketsResponse> {
    return this.helpCenterService.getAllTickets(page, limit, status);
  }

  @Roles(UserRole.ADMIN)
  @Mutation(() => SupportTicket)
  replyToTicket(@Args('input') input: ReplyToTicketInput): Promise<SupportTicket> {
    return this.helpCenterService.replyToTicket(input);
  }

  @Roles(UserRole.ADMIN)
  @Mutation(() => SupportTicket)
  updateTicketStatus(
    @Args('ticketId') ticketId: string,
    @Args('status') status: TicketStatus,
  ): Promise<SupportTicket> {
    return this.helpCenterService.updateTicketStatus(ticketId, status);
  }

  // ─── Help Videos ─────────────────────────────────────────────────────────────

  @Query(() => [HelpVideo], { name: 'helpVideos' })
  getHelpVideos(
    @Args('category', { nullable: true }) category?: string,
  ): Promise<HelpVideo[]> {
    return this.helpCenterService.getHelpVideos(category);
  }

  @Roles(UserRole.ADMIN)
  @Mutation(() => HelpVideo)
  createHelpVideo(
    @Args('title') title: string,
    @Args('muxPlaybackId') muxPlaybackId: string,
    @Args('description', { nullable: true }) description?: string,
    @Args('durationSeconds', { type: () => Int, nullable: true }) durationSeconds?: number,
    @Args('category', { nullable: true }) category?: string,
    @Args('sortOrder', { type: () => Int, nullable: true }) sortOrder?: number,
  ): Promise<HelpVideo> {
    return this.helpCenterService.createHelpVideo({
      title, muxPlaybackId, description, durationSeconds, category, sortOrder,
    });
  }

  @Roles(UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  deleteHelpVideo(@Args('videoId') videoId: string): Promise<MessageResponse> {
    return this.helpCenterService.deleteHelpVideo(videoId);
  }

  // ─── Help Articles ───────────────────────────────────────────────────────────

  @Query(() => HelpArticle, { name: 'helpArticle' })
  getHelpArticle(@Args('slug') slug: string): Promise<HelpArticle> {
    return this.helpCenterService.getHelpArticle(slug);
  }

  @Query(() => [HelpArticle], { name: 'helpArticles' })
  getHelpArticles(
    @Args('categoryId', { nullable: true }) categoryId?: string,
  ): Promise<HelpArticle[]> {
    return this.helpCenterService.listHelpArticles(categoryId);
  }

  @Mutation(() => HelpArticle)
  markArticleHelpful(
    @Args('input') input: MarkArticleHelpfulInput,
  ): Promise<HelpArticle> {
    return this.helpCenterService.markArticleHelpful(input.slug, input.helpful);
  }

  @Roles(UserRole.ADMIN)
  @Mutation(() => HelpArticle)
  createHelpArticle(
    @Args('input') input: CreateHelpArticleInput,
  ): Promise<HelpArticle> {
    return this.helpCenterService.createHelpArticle(input);
  }

  @Roles(UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  deleteHelpArticle(@Args('slug') slug: string): Promise<MessageResponse> {
    return this.helpCenterService.deleteHelpArticle(slug);
  }

  // ─── Popular Search Tags ─────────────────────────────────────────────────────

  @Query(() => [PopularSearchTag], { name: 'popularSearchTags' })
  getPopularSearchTags(
    @Args('limit', { type: () => Int, defaultValue: 8 }) limit: number,
    @Args('windowDays', { type: () => Int, defaultValue: 30 }) windowDays: number,
  ): Promise<PopularSearchTag[]> {
    return this.helpCenterService.getPopularSearchTags(limit, windowDays);
  }
}