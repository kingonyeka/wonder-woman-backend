import { InputType, Field, Int, ObjectType } from '@nestjs/graphql';
import {
  IsString, IsNotEmpty, MaxLength, IsOptional,
  IsArray, IsUrl, ValidateNested, IsBoolean, IsInt,
} from 'class-validator';
import { Type } from 'class-transformer';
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

// ─── Help Articles ────────────────────────────────────────────────────────────

@InputType()
export class CreateHelpArticleStepInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  body!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsUrl()
  imageUrl?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

@InputType()
export class CreateHelpArticleInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  slug!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  intro?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  proTipTitle?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  proTipBody?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  // Steps are created in the same call so admins can ship a complete
  // article in one mutation. Order is taken from array position if
  // sortOrder is omitted on individual steps.
  @Field(() => [CreateHelpArticleStepInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateHelpArticleStepInput)
  steps?: CreateHelpArticleStepInput[];

  // Optional list of slugs for the "Related articles" sidebar.
  // Slugs are used (not IDs) so admins can wire them up while drafting.
  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  relatedArticleSlugs?: string[];
}

@InputType()
export class MarkArticleHelpfulInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @Field()
  @IsBoolean()
  helpful!: boolean;
}

@ObjectType()
export class PopularSearchTag {
  @Field()
  query!: string;

  @Field(() => Int)
  count!: number;
}