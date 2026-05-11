import {
  InputType,
  Field,
  ObjectType,
  Int,
  PartialType,
} from '@nestjs/graphql';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  MaxLength,
  IsInt,
  Min,
  Max,
  IsUrl,
} from 'class-validator';
import { Type } from 'class-transformer';
import { LiveSession } from '../entities/live-session.entity';

// ─── Create Live Session (Creator only) ──────────────────────────────────────

@InputType()
export class CreateLiveSessionInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @Field()
  @IsDateString()
  scheduledAt!: string;
}

// ─── Update Live Session ──────────────────────────────────────────────────────

@InputType()
export class UpdateLiveSessionInput extends PartialType(CreateLiveSessionInput) {
  @Field()
  @IsString()
  @IsNotEmpty()
  id!: string;
}

// ─── Add Resource Link ────────────────────────────────────────────────────────

@InputType()
export class AddSessionLinkInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  sessionId!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title!: string;

  @Field()
  @IsUrl()
  url!: string;
}

// ─── Pagination ───────────────────────────────────────────────────────────────
//
// `daysAgo` is consumed only by the recordings query — passing it on
// other paginated queries is a no-op. Kept on the base DTO so a single
// input type covers every paginated section on the page.

@InputType()
export class LiveSessionPaginationInput {
  @Field(() => Int, { defaultValue: 1 })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page: number = 1;

  @Field(() => Int, { defaultValue: 12 })
  @IsInt()
  @Min(1)
  @Max(50)
  @Type(() => Number)
  limit: number = 12;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  @Type(() => Number)
  daysAgo?: number;
}

// ─── Paginated Sessions Response ──────────────────────────────────────────────

@ObjectType()
export class PaginatedLiveSessionsResponse {
  @Field(() => [LiveSession])
  sessions!: LiveSession[];

  @Field(() => Int)
  total!: number;

  @Field(() => Int)
  page!: number;

  @Field(() => Int)
  totalPages!: number;

  @Field()
  hasNextPage!: boolean;
}

// ─── Live Sessions Page Response ──────────────────────────────────────────────

@ObjectType()
export class LiveSessionsPageResponse {
  @Field(() => [LiveSession])
  liveNow!: LiveSession[];

  @Field(() => PaginatedLiveSessionsResponse)
  upcoming!: PaginatedLiveSessionsResponse;

  @Field(() => PaginatedLiveSessionsResponse)
  recordings!: PaginatedLiveSessionsResponse;
}

// ─── Stream Key Response (creator only) ──────────────────────────────────────

@ObjectType()
export class StreamKeyResponse {
  @Field()
  streamKey!: string;

  @Field({ nullable: true })
  ingestEndpoint?: string;

  @Field()
  sessionId!: string;
}