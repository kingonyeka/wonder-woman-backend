import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn,
} from 'typeorm';
import { Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';

export enum TicketStatus {
  OPEN       = 'open',
  IN_REVIEW  = 'in_review',
  RESOLVED   = 'resolved',
  CLOSED     = 'closed',
}

registerEnumType(TicketStatus, { name: 'TicketStatus' });

@ObjectType()
@Entity('support_tickets')
export class SupportTicket {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  userId!: string;

  @Field(() => User)
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn()
  user!: User;

  @Field()
  @Column()
  subject!: string;

  @Field()
  @Column({ type: 'text' })
  body!: string;

  @Field(() => TicketStatus)
  @Column({ type: 'varchar', default: TicketStatus.OPEN })
  status!: TicketStatus;

  @Field({ nullable: true })
  @Column({ nullable: true, type: 'text' })
  adminReply?: string;

  @Field({ nullable: true })
  @Column({ nullable: true, type: 'timestamptz' })
  repliedAt?: Date;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;
}
