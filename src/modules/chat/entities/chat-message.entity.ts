import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn,
} from 'typeorm';
import { Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';

export enum ChatMessageType {
  TEXT     = 'text',
  REACTION = 'reaction',
  SYSTEM   = 'system',
}

registerEnumType(ChatMessageType, { name: 'ChatMessageType' });

@ObjectType()
@Entity('chat_messages')
export class ChatMessage {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  sessionId!: string;

  @Column()
  userId!: string;

  @Field(() => User)
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn()
  user!: User;

  @Field()
  @Column({ type: 'text' })
  body!: string;

  @Field(() => ChatMessageType)
  @Column({ type: 'varchar', default: ChatMessageType.TEXT })
  type!: ChatMessageType;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;
}
