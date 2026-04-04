import {
  Injectable, NotFoundException, ForbiddenException, ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';

import { Faq } from './entities/faq.entity';
import { FaqCategory } from './entities/faq-category.entity';
import { SupportTicket, TicketStatus } from './entities/support-ticket.entity';
import { HelpVideo } from './entities/help-video.entity';
import {
  SubmitTicketInput, ReplyToTicketInput,
  CreateFaqInput, CreateFaqCategoryInput,
  PaginatedTicketsResponse,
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
  ) {}

  // ─── FAQ ─────────────────────────────────────────────────────────────────────

  async getFaqs(categoryId?: string): Promise<Faq[]> {
    const where = categoryId ? { categoryId } : {};
    return this.faqRepo.find({ where, order: { sortOrder: 'ASC', createdAt: 'ASC' } });
  }

  async searchFaqs(query: string): Promise<Faq[]> {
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
}
