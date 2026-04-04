import { InputType, Field, Int, ObjectType } from '@nestjs/graphql';
import { IsString, IsNotEmpty, MaxLength, IsOptional } from 'class-validator';
import { SupportTicket } from '../entities/support-ticket.entity';
import { Faq } from '../entities/faq.entity';

@InputType()
export class SubmitTicketInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  body!: string;
}

@InputType()
export class ReplyToTicketInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  ticketId!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  reply!: string;
}

@InputType()
export class CreateFaqInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  question!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  answer!: string;

  @Field({ nullable: true })
  @IsOptional()
  categoryId?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  sortOrder?: number;
}

@InputType()
export class CreateFaqCategoryInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  name!: string;

  @Field({ nullable: true })
  @IsOptional()
  iconUrl?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  sortOrder?: number;
}

@ObjectType()
export class PaginatedTicketsResponse {
  @Field(() => [SupportTicket])
  tickets!: SupportTicket[];

  @Field(() => Int)
  total!: number;

  @Field(() => Int)
  page!: number;

  @Field(() => Int)
  totalPages!: number;

  @Field()
  hasNextPage!: boolean;
}
