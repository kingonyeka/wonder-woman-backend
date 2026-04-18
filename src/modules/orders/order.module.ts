import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order.item.entity';
import { CartItem } from './entities/cart.item.entity';
import { PromoCode } from './entities/promo.code.entity';
import { OrdersService } from './order.service';
import { OrdersResolver } from './order.resolver';

import { Course } from '../courses/entities/course.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { MailModule } from '../../infrastructure/mail/mail.module';
import { AuthModule } from '../auth/auth.module';
import { NotificationSettingsModule } from '../notifications/notification.settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Order,
      OrderItem,
      CartItem,
      PromoCode,
      Course,
      CourseEnrollment,
    ]),
    MailModule,
    AuthModule,
    NotificationSettingsModule,
  ],
  providers: [OrdersService, OrdersResolver],
  exports: [OrdersService],
})
export class OrdersModule {}