import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import {
  Field,
  ID,
  Float,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';
import { OrderItem } from './order.item.entity';

export enum OrderStatus {
  PENDING   = 'pending',
  COMPLETED = 'completed',
  FAILED    = 'failed',
  REFUNDED  = 'refunded',
}

registerEnumType(OrderStatus, { name: 'OrderStatus' });

export enum PaymentMethod {
  CREDIT_CARD = 'credit_card',
  PAYPAL      = 'paypal',
}

registerEnumType(PaymentMethod, { name: 'PaymentMethod' });

@ObjectType()
@Entity('orders')
export class Order {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // e.g. "#PW-982341" (Image 2)
  @Field()
  @Column({ unique: true })
  orderNumber!: string;

  @Field(() => User)
  @ManyToOne(() => User, { eager: true, onDelete: 'SET NULL' })
  @JoinColumn()
  user!: User;

  @Column({ nullable: true })
  userId!: string;

  @Field(() => [OrderItem])
  @OneToMany(() => OrderItem, 'order', { cascade: true, eager: true })
  items!: OrderItem[];

  // ─── Pricing (Image 6 order summary, Image 2 receipt) ────────────────────────

  @Field(() => Float)
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  subtotal!: number;

  @Field(() => Float)
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  tax!: number;

  @Field(() => Float)
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  discount!: number;

  @Field(() => Float)
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  total!: number;

  // e.g. "WONDER10" (Image 6)
  @Field({ nullable: true })
  @Column({ nullable: true })
  promoCode?: string;

  // ─── Payment ──────────────────────────────────────────────────────────────────

  @Field(() => PaymentMethod, { nullable: true })
  @Column({ type: 'varchar', nullable: true })
  paymentMethod?: PaymentMethod;

  @Column({ nullable: true })
  paymentReference?: string;

  @Field(() => OrderStatus)
  @Column({ type: 'varchar', default: OrderStatus.PENDING })
  status!: OrderStatus;

  // ─── Billing details (Images 3, 4, 5) ────────────────────────────────────────

  @Field({ nullable: true })
  @Column({ nullable: true })
  billingFirstName?: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  billingLastName?: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  billingCountry?: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  billingZipCode?: string;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;
}