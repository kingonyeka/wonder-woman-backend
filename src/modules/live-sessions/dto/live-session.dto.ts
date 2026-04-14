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
// Single object returned by the liveSessionsPage query.
// The frontend calls ONE query and gets all three sections it needs
// to render the main Live Sessions page (Image 1):
//   - liveNow     → "Live now" section
//   - upcoming    → "Upcoming this week" section
//   - recordings  → "Past recordings" section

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

  /** RTMPS ingest endpoint — what the creator pastes into OBS / Streamlabs. */
  @Field({ nullable: true })
  ingestEndpoint?: string;

  @Field()
  sessionId!: string;
}