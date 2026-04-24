import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index,
} from 'typeorm';

/**
 * One row per call to searchFaqs / searchHelpArticles. Used to compute
 * "popular search tags" by aggregating recent rows. Not exposed via
 * GraphQL — this is purely an internal log.
 *
 * Kept deliberately tiny (no FKs) so logging never adds latency to the
 * search itself. Stored normalized (lowercased, trimmed) so the same
 * query in different cases counts together.
 */
@Entity('help_search_logs')
@Index(['queryNormalized'])
@Index(['createdAt'])
export class HelpSearchLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 200 })
  queryNormalized!: string;

  // Original (pre-normalization) form, capped to keep the table compact.
  // Useful for analytics / debugging only.
  @Column({ length: 200 })
  queryRaw!: string;

  // Nullable: we don't require auth on search.
  @Column({ nullable: true })
  userId?: string;

  @CreateDateColumn()
  createdAt!: Date;
}