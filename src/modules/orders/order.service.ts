import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import createMollieClient, { MollieClient, PaymentStatus, SequenceType } from '@mollie/api-client';

import { Order, OrderStatus, PaymentMethod } from './entities/order.entity';
import { OrderItem } from './entities/order.item.entity';
import { CartItem } from './entities/cart.item.entity';
import { PromoCode, DiscountType } from './entities/promo.code.entity';
import {
  AddToCartInput,
  CheckoutInput,
  CartSummary,
  PromoCodeResponse,
  PaginatedOrdersResponse,
  OrderStatusCounts,
} from './dto/order.dto';

import { Course } from '../courses/entities/course.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { User } from '../users/entities/user.entity';
import { PurchaseReceiptMail } from '../../infrastructure/mail/templates/purchase-receipt.mail';
import { EnrollmentMail } from '../../infrastructure/mail/templates/enrollment.mail';
import { NotificationService } from '../notifications/notification.service';
import { NotificationType } from '../notifications/entities/notification.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';

const TAX_RATE = 0.08; // 8% estimated tax (Image 6)

@Injectable()
export class OrdersService {
  private mollieClient: MollieClient;

  constructor(
    @InjectRepository(Order)
    private orderRepo: Repository<Order>,

    @InjectRepository(OrderItem)
    private orderItemRepo: Repository<OrderItem>,

    @InjectRepository(CartItem)
    private cartRepo: Repository<CartItem>,

    @InjectRepository(PromoCode)
    private promoRepo: Repository<PromoCode>,

    @InjectRepository(CourseEnrollment)
    private enrollmentRepo: Repository<CourseEnrollment>,

    @InjectRepository(Course)
    private courseRepo: Repository<Course>,

    private config: ConfigService,
    private purchaseReceiptMail: PurchaseReceiptMail,
    private enrollmentMail: EnrollmentMail,
    private notificationService: NotificationService,
  ) {
    this.mollieClient = createMollieClient({
      apiKey: this.config.get<string>('MOLLIE_API_KEY') ?? '',
    });
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  private generateOrderNumber(): string {
    const num = Math.floor(100000 + Math.random() * 900000);
    return `#PW-${num}`;
  }

  private async getCartItems(userId: string): Promise<CartItem[]> {
    return this.cartRepo.find({
      where: { userId },
      relations: ['course'],
      order: { addedAt: 'ASC' },
    });
  }

  private async calculateCartSummary(
    items: CartItem[],
    promoCode?: string,
  ): Promise<CartSummary> {
    const subtotal = items.reduce(
      (acc, item) => acc + Number(item.course.price),
      0,
    );

    let discount = 0;
    let discountPercentage: number | undefined;

    if (promoCode) {
      const promo = await this.promoRepo.findOne({
        where: { code: promoCode.toUpperCase(), isActive: true },
      });

      if (promo && (!promo.expiresAt || promo.expiresAt > new Date())) {
        if (promo.discountType === DiscountType.PERCENTAGE) {
          discount = (subtotal * Number(promo.discountValue)) / 100;
          discountPercentage = Number(promo.discountValue);
        } else {
          discount = Math.min(Number(promo.discountValue), subtotal);
        }
      }
    }

    const discounted = subtotal - discount;
    const tax = discounted * TAX_RATE;
    const total = discounted + tax;

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      tax: Math.round(tax * 100) / 100,
      discount: Math.round(discount * 100) / 100,
      total: Math.round(total * 100) / 100,
      promoCode: promoCode?.toUpperCase(),
      discountPercentage,
    };
  }

  // ─── Cart ─────────────────────────────────────────────────────────────────────

  async getCart(userId: string): Promise<{ items: CartItem[]; summary: CartSummary }> {
    const items = await this.getCartItems(userId);
    const summary = await this.calculateCartSummary(items);
    return { items, summary };
  }

  async addToCart(input: AddToCartInput, user: User): Promise<MessageResponse> {
    const course = await this.courseRepo.findOne({ where: { id: input.courseId } });
    if (!course) throw new NotFoundException('Course not found');

    if (course.isFree) {
      throw new BadRequestException(
        'This course is free. Use "Enroll now" instead of adding to cart.',
      );
    }

    const enrolled = await this.enrollmentRepo.findOne({
      where: { courseId: input.courseId, userId: user.id },
    });
    if (enrolled) {
      throw new ConflictException('You are already enrolled in this course');
    }

    const existing = await this.cartRepo.findOne({
      where: { courseId: input.courseId, userId: user.id },
    });
    if (existing) {
      throw new ConflictException('This course is already in your cart');
    }

    await this.cartRepo.save(
      this.cartRepo.create({
        user,
        userId: user.id,
        course,
        courseId: course.id,
      }),
    );

    return { success: true, message: 'Course added to cart' };
  }

  async removeFromCart(courseId: string, userId: string): Promise<MessageResponse> {
    const item = await this.cartRepo.findOne({ where: { courseId, userId } });
    if (!item) throw new NotFoundException('Item not in cart');
    await this.cartRepo.remove(item);
    return { success: true, message: 'Course removed from cart' };
  }

  async clearCart(userId: string): Promise<MessageResponse> {
    await this.cartRepo.delete({ userId });
    return { success: true, message: 'Cart cleared' };
  }

  async applyPromoCode(code: string, userId: string): Promise<PromoCodeResponse> {
    const promo = await this.promoRepo.findOne({
      where: { code: code.toUpperCase(), isActive: true },
    });

    if (!promo) return { valid: false, message: 'Invalid promo code' };

    if (promo.expiresAt && promo.expiresAt < new Date()) {
      return { valid: false, message: 'This promo code has expired' };
    }

    if (promo.maxUses && promo.usedCount >= promo.maxUses) {
      return { valid: false, message: 'This promo code has reached its usage limit' };
    }

    const items = await this.getCartItems(userId);
    if (!items.length) return { valid: false, message: 'Your cart is empty' };

    const cartSummary = await this.calculateCartSummary(items, code);

    return {
      valid: true,
      message: `Promo code ${code.toUpperCase()} applied!`,
      discountValue: Number(promo.discountValue),
      discountType: promo.discountType,
      cartSummary,
    };
  }

  // ─── Checkout ─────────────────────────────────────────────────────────────────

  async initiateCheckout(
    input: CheckoutInput,
    user: User,
  ): Promise<{ orderId: string; checkoutUrl?: string }> {
    const items = await this.getCartItems(user.id);
    if (!items.length) throw new BadRequestException('Your cart is empty');

    const summary = await this.calculateCartSummary(items, input.promoCode);

    const orderItems = items.map((item) =>
      this.orderItemRepo.create({
        course: item.course,
        courseId: item.courseId,
        pricePaid: item.course.price,
      }),
    );

    const order = await this.orderRepo.save(
      this.orderRepo.create({
        orderNumber: this.generateOrderNumber(),
        user,
        userId: user.id,
        subtotal: summary.subtotal,
        tax: summary.tax,
        discount: summary.discount,
        total: summary.total,
        promoCode: input.promoCode?.toUpperCase(),
        paymentMethod: input.paymentMethod,
        billingFirstName: input.firstName,
        billingLastName: input.lastName,
        billingCountry: input.country,
        billingZipCode: input.zipCode,
        status: OrderStatus.PENDING,
        items: orderItems,
      }),
    );

    if (input.paymentMethod === PaymentMethod.MOLLIE) {
      const frontendUrl = this.config.get<string>('FRONTEND_URL');
      const payment = await this.mollieClient.payments.create({
        amount: { currency: 'USD', value: Number(summary.total).toFixed(2) },
        description: `Order ${order.orderNumber}`,
        redirectUrl: `${frontendUrl}/payment-success?orderId=${order.id}`,
        metadata: { orderId: order.id },
        sequenceType: SequenceType.oneoff,
      });

      order.paymentReference = payment.id;
      await this.orderRepo.save(order);

      return {
        orderId: order.id,
        checkoutUrl: payment.getCheckoutUrl() ?? undefined,
      };
    }

    return { orderId: order.id };
  }

  async confirmMolliePayment(orderId: string): Promise<Order> {
    const order = await this.orderRepo.findOne({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.status !== OrderStatus.PENDING) {
      // Already completed or failed — return as-is for idempotency
      return order;
    }
    if (!order.paymentReference) {
      throw new BadRequestException('Order has no Mollie payment reference');
    }

    const payment = await this.mollieClient.payments.get(order.paymentReference);

    if (payment.status === PaymentStatus.paid) {
      return this.completeOrder(order);
    }

    if (
      payment.status === PaymentStatus.failed ||
      payment.status === PaymentStatus.canceled ||
      payment.status === PaymentStatus.expired
    ) {
      order.status = OrderStatus.FAILED;
      await this.orderRepo.save(order);
      throw new BadRequestException(`Mollie payment ${payment.status}`);
    }

    // Still pending/open — return order as-is, frontend can retry
    return order;
  }

  async confirmCreditCardPayment(
    orderId: string,
    paymentReference: string,
  ): Promise<Order> {
    const order = await this.orderRepo.findOne({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Order is not pending');
    }
    order.paymentReference = paymentReference;
    return this.completeOrder(order);
  }

  async completeOrderById(orderId: string): Promise<Order> {
    const order = await this.orderRepo.findOne({
      where: { id: orderId },
      relations: ['user', 'user.profile', 'items', 'items.course', 'items.course.instructor', 'items.course.instructor.profile'],
    });
    if (!order) throw new Error(`Order ${orderId} not found`);
    return this.completeOrder(order);
  }

  async completeOrder(order: Order): Promise<Order> {
    order.status = OrderStatus.COMPLETED;
    const saved = await this.orderRepo.save(order);

    for (const item of order.items) {
      const existing = await this.enrollmentRepo.findOne({
        where: { courseId: item.courseId, userId: order.userId },
      });

      if (!existing) {
        await this.enrollmentRepo.save(
          this.enrollmentRepo.create({
            courseId: item.courseId,
            userId: order.userId,
            isPaid: true,
          }),
        );
        await this.courseRepo.increment({ id: item.courseId }, 'enrolledCount', 1);

        // Send enrollment email per course (non-blocking)
        const instructorName = item.course?.instructor?.profile
          ? `${item.course.instructor.profile.firstName} ${item.course.instructor.profile.lastName}`.trim()
          : undefined;
        this.enrollmentMail
          .send(
            order.user.email,
            order.user.profile?.firstName || 'Student',
            item.course.title,
            item.course.slug,
            item.course.thumbnailUrl,
            instructorName,
            item.course.totalLectures,
            item.course.durationLabel,
          )
          .catch(() => null);

        // In-app notification per course enrolled
        this.notificationService
          .create(
            order.userId,
            NotificationType.ENROLLMENT,
            `Enrolled in ${item.course.title}`,
            `You now have access to "${item.course.title}". Start watching anytime.`,
            { courseId: item.courseId, courseSlug: item.course.slug, orderId: order.id },
          )
          .catch(() => null);
      }
    }

    await this.cartRepo.delete({ userId: order.userId });

    if (order.promoCode) {
      await this.promoRepo.increment({ code: order.promoCode }, 'usedCount', 1);
    }

    await this.purchaseReceiptMail.send(
      order.user.email,
      order.user.profile?.firstName || '',
      order,
    );

    // Overall purchase-complete notification
    const itemCount = order.items?.length ?? 0;
    this.notificationService
      .create(
        order.userId,
        NotificationType.ORDER_COMPLETE,
        'Purchase confirmed',
        `Your order ${order.orderNumber} is confirmed. ${itemCount} ${itemCount === 1 ? 'course' : 'courses'} added to your library.`,
        { orderId: order.id, orderNumber: order.orderNumber },
      )
      .catch(() => null);

    return saved;
  }


  // ─── Order History ────────────────────────────────────────────────────────────

  /**
   * getMyOrders — powers the Order History page.
   *
   * Returns the user's full order history (all statuses) in reverse-chrono
   * order, paginated, plus per-status counts for the tab badges (All /
   * Completed / Pending / Failed). Counts are always computed across the
   * user's full history regardless of the current `status` filter, so the
   * badge numbers stay stable as the user clicks between tabs.
   */
  async getMyOrders(
    userId: string,
    page = 1,
    limit = 10,
    status?: OrderStatus,
  ): Promise<PaginatedOrdersResponse> {
    const skip = (page - 1) * limit;

    const where: { userId: string; status?: OrderStatus } = { userId };
    if (status) where.status = status;

    const [orders, total] = await this.orderRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    // Single grouped query for all the tab badges
    const rawCounts = await this.orderRepo
      .createQueryBuilder('o')
      .select('o.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('o.userId = :userId', { userId })
      .groupBy('o.status')
      .getRawMany<{ status: OrderStatus; count: string }>();

    const countFor = (s: OrderStatus): number =>
      Number(rawCounts.find((r) => r.status === s)?.count ?? 0);

    const statusCounts: OrderStatusCounts = {
      completed: countFor(OrderStatus.COMPLETED),
      pending: countFor(OrderStatus.PENDING),
      failed: countFor(OrderStatus.FAILED),
      refunded: countFor(OrderStatus.REFUNDED),
      all: rawCounts.reduce((sum, r) => sum + Number(r.count), 0),
    };

    const totalPages = total === 0 ? 1 : Math.ceil(total / limit);

    return {
      orders,
      total,
      page,
      totalPages,
      hasNextPage: page < totalPages,
      statusCounts,
    };
  }

  async getOrderById(orderId: string, userId: string): Promise<Order> {
    const order = await this.orderRepo.findOne({ where: { id: orderId, userId } });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  /**
   * getOrderReceiptHtml — powers the Order History "Download Receipt" button.
   *
   * Loads the order with every relation the receipt template needs and
   * delegates rendering to PurchaseReceiptMail.renderHtml — same template
   * the email uses, single source of truth.
   */
  async getOrderReceiptHtml(orderId: string, userId: string): Promise<string> {
    const order = await this.orderRepo.findOne({
      where: { id: orderId, userId },
      relations: [
        'user',
        'user.profile',
        'items',
        'items.course',
      ],
    });
    if (!order) throw new NotFoundException('Order not found');
    return this.purchaseReceiptMail.renderHtml(order);
  }

  // ─── Admin ────────────────────────────────────────────────────────────────────

  async adminCreatePromoCode(
    code: string,
    discountType: DiscountType,
    discountValue: number,
    expiresAt?: Date,
    maxUses?: number,
  ): Promise<PromoCode> {
    const existing = await this.promoRepo.findOne({
      where: { code: code.toUpperCase() },
    });
    if (existing) throw new ConflictException('Promo code already exists');

    return this.promoRepo.save(
      this.promoRepo.create({
        code: code.toUpperCase(),
        discountType,
        discountValue,
        expiresAt,
        maxUses,
      }),
    );
  }
}