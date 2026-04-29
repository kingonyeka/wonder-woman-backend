import { Resolver, Query, Mutation, Args, ObjectType, Field, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { OrdersService } from './order.service';
import { Order, OrderStatus } from './entities/order.entity';
import { CartItem } from './entities/cart.item.entity';
import { PromoCode, DiscountType } from './entities/promo.code.entity';
import {
  AddToCartInput,
  CheckoutInput,
  CartSummary,
  PromoCodeResponse,
  PaginatedOrdersResponse,
} from './dto/order.dto';

import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import { User, UserRole } from '../users/entities/user.entity';
import { MessageResponse } from '../../common/dto/message-response.dto';

// ─── Cart response ────────────────────────────────────────────────────────────

@ObjectType()
class CartResponse {
  @Field(() => [CartItem])
  items!: CartItem[];

  @Field(() => CartSummary)
  summary!: CartSummary;
}

// ─── Checkout result ──────────────────────────────────────────────────────────

@ObjectType()
class CheckoutResult {
  @Field()
  orderId!: string;

  @Field({ nullable: true })
  checkoutUrl?: string;
}

@Resolver()
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersResolver {
  constructor(private readonly ordersService: OrdersService) {}

  // ─── Cart Queries ─────────────────────────────────────────────────────────────

  /** cartCount — powers the badge number on the cart icon in nav */
  @Query(() => Int, { name: 'cartCount' })
  async getCartCount(@CurrentUser() user: User): Promise<number> {
    const cart = await this.ordersService.getCart(user.id);
    return cart.items.length;
  }

  /**
   * myCart — powers the Cart page (Image 6).
   *
   * query {
   *   myCart {
   *     items {
   *       id addedAt
   *       course { id title thumbnailUrl price originalPrice isLimitedTimeOffer
   *                durationLabel totalLectures enrolledCount
   *                instructor { profile { firstName } } }
   *     }
   *     summary { subtotal tax discount total promoCode discountPercentage }
   *   }
   * }
   */
  @Query(() => CartResponse, { name: 'myCart' })
  getCart(@CurrentUser() user: User): Promise<CartResponse> {
    return this.ordersService.getCart(user.id);
  }

  // ─── Cart Mutations ───────────────────────────────────────────────────────────

  /** "Add to cart" button on course detail page (Image 7) */
  @Mutation(() => MessageResponse)
  addToCart(
    @Args('input') input: AddToCartInput,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.ordersService.addToCart(input, user);
  }

  /** Trash icon on cart item (Image 6) */
  @Mutation(() => MessageResponse)
  removeFromCart(
    @Args('courseId') courseId: string,
    @CurrentUser() user: User,
  ): Promise<MessageResponse> {
    return this.ordersService.removeFromCart(courseId, user.id);
  }

  /** "Empty cart" button (Image 6) */
  @Mutation(() => MessageResponse)
  clearCart(@CurrentUser() user: User): Promise<MessageResponse> {
    return this.ordersService.clearCart(user.id);
  }

  /**
   * applyPromoCode — promo code input (Image 6: "WONDER10 Applied").
   *
   * mutation {
   *   applyPromoCode(code: "WONDER10") {
   *     valid message discountValue discountType
   *     cartSummary { subtotal tax discount discountPercentage total }
   *   }
   * }
   */
  @Mutation(() => PromoCodeResponse)
  applyPromoCode(
    @Args('code') code: string,
    @CurrentUser() user: User,
  ): Promise<PromoCodeResponse> {
    return this.ordersService.applyPromoCode(code, user.id);
  }

  // ─── Checkout ─────────────────────────────────────────────────────────────────

  /**
   * initiateCheckout — creates a Mollie payment and returns the hosted checkout URL.
   *
   * mutation {
   *   initiateCheckout(input: {
   *     firstName: "John" lastName: "Doe" country: "US" zipCode: "110097"
   *     paymentMethod: MOLLIE promoCode: "WONDER10"
   *   }) {
   *     orderId checkoutUrl
   *   }
   * }
   */
  @Mutation(() => CheckoutResult)
  async initiateCheckout(
    @Args('input') input: CheckoutInput,
    @CurrentUser() user: User,
  ): Promise<CheckoutResult> {
    return this.ordersService.initiateCheckout(input, user);
  }

  /**
   * confirmMolliePayment — called after Mollie redirects back to /payment-success.
   * Fetches the payment status from Mollie by the stored paymentReference,
   * completes the order if paid, and grants course access.
   */
  @Mutation(() => Order)
  confirmMolliePayment(
    @Args('orderId') orderId: string,
  ): Promise<Order> {
    return this.ordersService.confirmMolliePayment(orderId);
  }

  /**
   * confirmCreditCardPayment — called after frontend processes the card.
   */
  @Mutation(() => Order)
  confirmCreditCardPayment(
    @Args('orderId') orderId: string,
    @Args('paymentReference') paymentReference: string,
  ): Promise<Order> {
    return this.ordersService.confirmCreditCardPayment(orderId, paymentReference);
  }

  // ─── Order History ────────────────────────────────────────────────────────────

  /**
   * myOrders — purchase history (powers the Order History page).
   *
   * Returns the user's full order history (all statuses) when no `status`
   * filter is passed, plus per-status counts for the tab badges.
   *
   * query {
   *   myOrders(status: COMPLETED) {
   *     orders {
   *       id orderNumber createdAt total status
   *       items { course { id title thumbnailUrl durationLabel totalLectures enrolledCount } pricePaid }
   *     }
   *     total totalPages hasNextPage
   *     statusCounts { all completed pending failed refunded }
   *   }
   * }
   */
  @Query(() => PaginatedOrdersResponse, { name: 'myOrders' })
  getMyOrders(
    @CurrentUser() user: User,
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 10 }) limit: number,
    @Args('status', { type: () => OrderStatus, nullable: true }) status?: OrderStatus,
  ): Promise<PaginatedOrdersResponse> {
    return this.ordersService.getMyOrders(user.id, page, limit, status);
  }

  /**
   * order — single order by ID — powers the Payment Success page (Image 2)
   * and the "View Order" button on Order History.
   */
  @Query(() => Order, { name: 'order' })
  getOrder(
    @Args('orderId') orderId: string,
    @CurrentUser() user: User,
  ): Promise<Order> {
    return this.ordersService.getOrderById(orderId, user.id);
  }

  /**
   * orderReceiptHtml — powers the Order History "Download Receipt" button.
   *
   * Returns the rendered receipt HTML (same template as the purchase-receipt
   * email — single source of truth). The frontend writes the HTML into a
   * new window and triggers the print dialog so the user saves as PDF.
   */
  @Query(() => String, { name: 'orderReceiptHtml' })
  getOrderReceiptHtml(
    @Args('orderId') orderId: string,
    @CurrentUser() user: User,
  ): Promise<string> {
    return this.ordersService.getOrderReceiptHtml(orderId, user.id);
  }

  // ─── Admin ────────────────────────────────────────────────────────────────────

  /** Admin creates promo codes like "WONDER10" (Image 6) */
  @Roles(UserRole.ADMIN)
  @Mutation(() => PromoCode)
  createPromoCode(
    @Args('code') code: string,
    @Args('discountType') discountType: DiscountType,
    @Args('discountValue') discountValue: number,
    @Args('expiresAt', { nullable: true }) expiresAt?: Date,
    @Args('maxUses', { type: () => Int, nullable: true }) maxUses?: number,
  ): Promise<PromoCode> {
    return this.ordersService.adminCreatePromoCode(
      code,
      discountType,
      discountValue,
      expiresAt,
      maxUses,
    );
  }
}