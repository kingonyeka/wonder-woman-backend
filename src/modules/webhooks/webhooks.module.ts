import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WebhooksController } from './webhooks.controller';
import { CourseLecture } from '../courses/entities/course-lecture.entity';
import { LiveSession } from '../live-sessions/entities/live-session.entity';
import { Order } from '../orders/entities/order.entity';
import { OrdersModule } from '../orders/order.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([CourseLecture, LiveSession, Order]),
    OrdersModule,
  ],
  controllers: [WebhooksController],
})
export class WebhooksModule {}
