import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { Field, ID, Float, Int, ObjectType, registerEnumType } from '@nestjs/graphql';

export enum DiscountType {
  PERCENTAGE = 'percentage',
  FIXED      = 'fixed',
}

registerEnumType(DiscountType, { name: 'DiscountType' });

@ObjectType()
@Entity('promo_codes')
export class PromoCode {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column({ unique: true })
  code!: string;

  @Field(() => DiscountType)
  @Column({ type: 'varchar', default: DiscountType.PERCENTAGE })
  discountType!: DiscountType;

  @Field(() => Float)
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  discountValue!: number;

  @Field()
  @Column({ default: true })
  isActive!: boolean;

  @Field({ nullable: true })
  @Column({ nullable: true, type: 'timestamptz' })
  expiresAt?: Date;

  @Field(() => Int, { nullable: true })
  @Column({ nullable: true, type: 'int' })
  maxUses?: number;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  usedCount!: number;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;
}