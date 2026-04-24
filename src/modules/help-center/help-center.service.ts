import {
  Injectable, NotFoundException, ForbiddenException, ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, In, Repository } from 'typeorm';

import { Faq } from './entities/faq.entity';
import { FaqCategory } from './entities/faq-category.entity';
import { SupportTicket, TicketStatus } from './entities/support-ticket.entity';
import { HelpVideo } from './entities/help-video.entity';
import { HelpArticle } from './entities/help-article.entity';
import { HelpArticleStep } from './entities/help-article-step.entity';
import { HelpSearchLog } from './entities/help-search-log.entity';
import {
  SubmitTicketInput, ReplyToTicketInput,
  CreateFaqInput, CreateFaqCategoryInput,
  PaginatedTicketsResponse,
  CreateHelpArticleInput, PopularSearchTag,
} from './dto/help-center.dto';
import { User } from '../users/entities/user.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';

@Injectable()
export class HelpCenterService {
  constructor(
    @InjectRepository(Faq)
    private faqRepo: Repository<Faq>,

    @InjectRepository(FaqCategory)
    private categoryRepo: Repository<FaqCategory>,

    @InjectRepository(SupportTicket)
    private ticketRepo: Repository<SupportTicket>,

    @InjectRepository(HelpVideo)
    private videoRepo: Repository<HelpVideo>,

    @InjectRepository(HelpArticle)
    private articleRepo: Repository<HelpArticle>,

    @InjectRepository(HelpArticleStep)
    private stepRepo: Repository<HelpArticleStep>,

    @InjectRepository(HelpSearchLog)
    private searchLogRepo: Repository<HelpSearchLog>,
  ) {}

  // ─── FAQ ─────────────────────────────────────────────────────────────────────

  async getFaqs(categoryId?: string): Promise<Faq[]> {
    const where = categoryId ? { categoryId } : {};
    return this.faqRepo.find({ where, order: { sortOrder: 'ASC', createdAt: 'ASC' } });
  }

  async searchFaqs(query: string, userId?: string): Promise<Faq[]> {
    // Fire-and-forget log so we can derive popular tags later. Failures
    // here must never break the search itself.
    void this.logSearch(query, userId);

    return this.faqRepo.find({
      where: [
        { question: ILike(`%${query}%`) },
        { answer: ILike(`%${query}%`) },
      ],
      order: { sortOrder: 'ASC' },
      take: 20,
    });
  }

  async getFaqCategories(): Promise<FaqCategory[]> {
    return this.categoryRepo.find({ order: { sortOrder: 'ASC', name: 'ASC' } });
  }

  // ─── Admin: Manage FAQs ───────────────────────────────────────────────────────

  async createFaqCategory(input: CreateFaqCategoryInput): Promise<FaqCategory> {
    const existing = await this.categoryRepo.findOne({ where: { name: input.name } });
    if (existing) throw new ConflictException('FAQ category already exists');
    return this.categoryRepo.save(this.categoryRepo.create(input));
  }

  async createFaq(input: CreateFaqInput): Promise<Faq> {
    if (input.categoryId) {
      const cat = await this.categoryRepo.findOne({ where: { id: input.categoryId } });
      if (!cat) throw new NotFoundException('FAQ category not found');
    }
    return this.faqRepo.save(this.faqRepo.create(input));
  }

  async updateFaq(id: string, input: Partial<CreateFaqInput>): Promise<Faq> {
    const faq = await this.faqRepo.findOne({ where: { id } });
    if (!faq) throw new NotFoundException('FAQ not found');
    Object.assign(faq, input);
    return this.faqRepo.save(faq);
  }

  async deleteFaq(id: string): Promise<MessageResponse> {
    const faq = await this.faqRepo.findOne({ where: { id } });
    if (!faq) throw new NotFoundException('FAQ not found');
    await this.faqRepo.remove(faq);
    return { success: true, message: 'FAQ deleted' };
  }

  // ─── Support Tickets ─────────────────────────────────────────────────────────

  async submitTicket(input: SubmitTicketInput, user: User): Promise<SupportTicket> {
    return this.ticketRepo.save(
      this.ticketRepo.create({
        subject: input.subject,
        body: input.body,
        userId: user.id,
        user,
        status: TicketStatus.OPEN,
      }),
    );
  }

  async getMyTickets(userId: string, page = 1, limit = 10): Promise<PaginatedTicketsResponse> {
    const skip = (page - 1) * limit;
    const [tickets, total] = await this.ticketRepo.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });
    return {
      tickets,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
    };
  }

  async getMyTicket(ticketId: string, userId: string): Promise<SupportTicket> {
    const ticket = await this.ticketRepo.findOne({ where: { id: ticketId, userId } });
    if (!ticket) throw new NotFoundException('Ticket not found');
    return ticket;
  }

  // ─── Admin: Manage Tickets ────────────────────────────────────────────────────

  async getAllTickets(
    page = 1,
    limit = 20,
    status?: TicketStatus,
  ): Promise<PaginatedTicketsResponse> {
    const skip = (page - 1) * limit;
    const where = status ? { status } : {};
    const [tickets, total] = await this.ticketRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });
    return {
      tickets,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
    };
  }

  async replyToTicket(input: ReplyToTicketInput): Promise<SupportTicket> {
    const ticket = await this.ticketRepo.findOne({ where: { id: input.ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    ticket.adminReply = input.reply;
    ticket.repliedAt = new Date();
    ticket.status = TicketStatus.RESOLVED;

    return this.ticketRepo.save(ticket);
  }

  async updateTicketStatus(ticketId: string, status: TicketStatus): Promise<SupportTicket> {
    const ticket = await this.ticketRepo.findOne({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found');
    ticket.status = status;
    return this.ticketRepo.save(ticket);
  }

  // ─── Help Videos ─────────────────────────────────────────────────────────────

  async getHelpVideos(category?: string): Promise<HelpVideo[]> {
    const where = category ? { category } : {};
    return this.videoRepo.find({ where, order: { sortOrder: 'ASC', createdAt: 'DESC' } });
  }

  async createHelpVideo(data: {
    title: string;
    description?: string;
    muxPlaybackId: string;
    durationSeconds?: number;
    category?: string;
    sortOrder?: number;
  }): Promise<HelpVideo> {
    return this.videoRepo.save(this.videoRepo.create(data));
  }

  async deleteHelpVideo(id: string): Promise<MessageResponse> {
    const video = await this.videoRepo.findOne({ where: { id } });
    if (!video) throw new NotFoundException('Help video not found');
    await this.videoRepo.remove(video);
    return { success: true, message: 'Help video deleted' };
  }

  // ─── Help Articles ────────────────────────────────────────────────────────────

  /** Public: fetch a single article by slug, with steps and related articles. */
  async getHelpArticle(slug: string): Promise<HelpArticle> {
    const article = await this.articleRepo.findOne({
      where: { slug },
      relations: ['relatedArticles'],
    });
    if (!article) throw new NotFoundException('Help article not found');
    // Steps are eager-loaded but not ordered by the eager loader — sort here.
    article.steps = (article.steps ?? []).sort((a, b) => a.sortOrder - b.sortOrder);
    return article;
  }

  /** Public: list articles, optionally filtered by category. */
  async listHelpArticles(categoryId?: string): Promise<HelpArticle[]> {
    const where = categoryId ? { categoryId } : {};
    return this.articleRepo.find({
      where,
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });
  }

  /**
   * Public: increment the helpful or unhelpful counter on an article.
   * Anonymous + idempotent-friendly — we don't dedupe per user because the
   * UI buttons are advisory feedback, not a poll. Could be tightened later
   * with a (userId, articleId) uniqueness table if abuse becomes a problem.
   */
  async markArticleHelpful(slug: string, helpful: boolean): Promise<HelpArticle> {
    const article = await this.articleRepo.findOne({ where: { slug } });
    if (!article) throw new NotFoundException('Help article not found');

    if (helpful) {
      article.helpfulCount += 1;
    } else {
      article.unhelpfulCount += 1;
    }
    return this.articleRepo.save(article);
  }

  // ─── Admin: Help Article CRUD ────────────────────────────────────────────────

  async createHelpArticle(input: CreateHelpArticleInput): Promise<HelpArticle> {
    if (input.categoryId) {
      const cat = await this.categoryRepo.findOne({ where: { id: input.categoryId } });
      if (!cat) throw new NotFoundException('FAQ category not found');
    }

    const existing = await this.articleRepo.findOne({ where: { slug: input.slug } });
    if (existing) throw new ConflictException('An article with this slug already exists');

    const steps = (input.steps ?? []).map((s, idx) =>
      this.stepRepo.create({
        title: s.title,
        body: s.body,
        imageUrl: s.imageUrl,
        // Fall back to array order so admins don't have to number every step.
        sortOrder: s.sortOrder ?? idx,
      }),
    );

    const article = this.articleRepo.create({
      slug: input.slug,
      title: input.title,
      intro: input.intro,
      proTipTitle: input.proTipTitle,
      proTipBody: input.proTipBody,
      categoryId: input.categoryId,
      sortOrder: input.sortOrder ?? 0,
      steps,
    });

    const saved = await this.articleRepo.save(article);

    // Wire up related articles by slug. Anything not found is silently
    // skipped — no point failing the whole create over a typo.
    if (input.relatedArticleSlugs?.length) {
      const related = await this.articleRepo.find({
        where: { slug: In(input.relatedArticleSlugs) },
      });
      saved.relatedArticles = related;
      await this.articleRepo.save(saved);
    }

    return this.getHelpArticle(saved.slug);
  }

  async deleteHelpArticle(slug: string): Promise<MessageResponse> {
    const article = await this.articleRepo.findOne({ where: { slug } });
    if (!article) throw new NotFoundException('Help article not found');
    await this.articleRepo.remove(article);
    return { success: true, message: 'Help article deleted' };
  }

  // ─── Popular Search Tags ─────────────────────────────────────────────────────

  /**
   * Internal: log a search query so popular tags can be derived later.
   * Normalizes the input (lowercased + trimmed + whitespace collapsed) so
   * "How to enroll", "  HOW TO ENROLL", and "how to  enroll" all aggregate
   * as one tag. Silently swallows errors — logging must not break search.
   */
  private async logSearch(query: string, userId?: string): Promise<void> {
    const raw = query?.trim();
    if (!raw) return;

    const normalized = raw.toLowerCase().replace(/\s+/g, ' ');
    // Skip noise: extremely short queries dominate popularity charts but
    // aren't useful as tag suggestions.
    if (normalized.length < 3) return;

    try {
      await this.searchLogRepo.save(
        this.searchLogRepo.create({
          queryRaw: raw.substring(0, 200),
          queryNormalized: normalized.substring(0, 200),
          userId,
        }),
      );
    } catch {
      // intentional: swallow logging failures
    }
  }

  /**
   * Public: top N most-searched terms in the last `windowDays` days.
   * Defaults: top 8 over the last 30 days. Uses raw aggregation for
   * performance; the table is append-only and indexed on queryNormalized.
   */
  async getPopularSearchTags(
    limit = 8,
    windowDays = 30,
  ): Promise<PopularSearchTag[]> {
    const since = new Date();
    since.setDate(since.getDate() - windowDays);

    const rows = await this.searchLogRepo
      .createQueryBuilder('log')
      .select('log.queryNormalized', 'query')
      .addSelect('COUNT(*)', 'count')
      .where('log.createdAt >= :since', { since })
      .groupBy('log.queryNormalized')
      .orderBy('count', 'DESC')
      .limit(Math.max(1, Math.min(limit, 20)))
      .getRawMany<{ query: string; count: string }>();

    return rows.map((r) => ({
      query: r.query,
      // PG returns COUNT(*) as a string — parse to a real int for GraphQL.
      count: parseInt(r.count, 10),
    }));
  }
}