import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WebhooksController } from './webhooks.controller';
import { CourseLecture } from '../courses/entities/course-lecture.entity';
import { Order } from '../orders/entities/order.entity';
import { OrdersModule } from '../orders/order.module';
import { LiveSessionsModule } from '../live-sessions/live-session.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([CourseLecture, Order]),
    OrdersModule,
    LiveSessionsModule,
  ],
  controllers: [WebhooksController],
})
export class WebhooksModule {}
