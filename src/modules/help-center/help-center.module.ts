import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Faq } from './entities/faq.entity';
import { FaqCategory } from './entities/faq-category.entity';
import { SupportTicket } from './entities/support-ticket.entity';
import { HelpVideo } from './entities/help-video.entity';
import { HelpArticle } from './entities/help-article.entity';
import { HelpArticleStep } from './entities/help-article-step.entity';
import { HelpSearchLog } from './entities/help-search-log.entity';

import { HelpCenterService } from './help-center.service';
import { HelpCenterResolver } from './help-center.resolver';

import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Faq, FaqCategory, SupportTicket, HelpVideo,
      HelpArticle, HelpArticleStep, HelpSearchLog,
    ]),
    AuthModule,
  ],
  providers: [HelpCenterService, HelpCenterResolver],
  exports: [HelpCenterService],
})
export class HelpCenterModule {}