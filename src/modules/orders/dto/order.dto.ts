import { InputType, Field, ObjectType, Float, Int } from '@nestjs/graphql';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsEnum,
} from 'class-validator';
import { Order } from '../entities/order.entity';
import { PaymentMethod } from '../entities/order.entity';


// ─── Cart ─────────────────────────────────────────────────────────────────────

@InputType()
export class AddToCartInput {
  @Field()
  @IsUUID()
  courseId!: string;
}

// ─── Cart Summary (Image 6 right panel) ──────────────────────────────────────

@ObjectType()
export class CartSummary {
  @Field(() => Float)
  subtotal!: number;

  @Field(() => Float)
  tax!: number;

  @Field(() => Float)
  discount!: number;

  @Field(() => Float)
  total!: number;

  @Field({ nullable: true })
  promoCode?: string;

  @Field(() => Float, { nullable: true })
  discountPercentage?: number;
}

// ─── Checkout ─────────────────────────────────────────────────────────────────

@InputType()
export class CheckoutInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  country!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  zipCode!: string;

  @Field()
  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  promoCode?: string;
}

// ─── Promo Code Response ──────────────────────────────────────────────────────

@ObjectType()
export class PromoCodeResponse {
  @Field()
  valid!: boolean;

  @Field({ nullable: true })
  message?: string;

  @Field(() => Float, { nullable: true })
  discountValue?: number;

  @Field({ nullable: true })
  discountType?: string;

  @Field(() => CartSummary, { nullable: true })
  cartSummary?: CartSummary;
}

// ─── Order Status Counts (Order History tab badges) ──────────────────────────

@ObjectType()
export class OrderStatusCounts {
  @Field(() => Int)
  all!: number;

  @Field(() => Int)
  completed!: number;

  @Field(() => Int)
  pending!: number;

  @Field(() => Int)
  failed!: number;

  @Field(() => Int)
  refunded!: number;
}

// ─── Paginated Orders ─────────────────────────────────────────────────────────

@ObjectType()
export class PaginatedOrdersResponse {
  @Field(() => [Order])
  orders!: Order[];

  @Field(() => Int)
  total!: number;

  @Field(() => Int)
  page!: number;

  @Field(() => Int)
  totalPages!: number;

  @Field()
  hasNextPage!: boolean;

  // Per-status counts for the Order History tab badges (Image: All / Completed
  // / Pending / Failed). Always reflects the user's full history regardless of
  // the current `status` filter, so tab counts stay stable as the user clicks
  // between tabs.
  @Field(() => OrderStatusCounts)
  statusCounts!: OrderStatusCounts;
}