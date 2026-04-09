import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';

@ObjectType()
@Entity('user_streaks')
export class UserStreak {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  userId!: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user!: User;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  currentStreak!: number;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  longestStreak!: number;

  @Field({ nullable: true })
  @Column({ type: 'timestamptz', nullable: true })
  lastLoginDate?: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;
}