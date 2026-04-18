/**
 * Add Test Videos — one-shot patch script
 *
 * Updates existing seeded rows in place so the video/streaming features
 * are testable end-to-end without having to drop the schema and reseed.
 *
 * Uses raw SQL (not the ORM layer) so we don't need to register every
 * related entity just to run four UPDATE statements.
 *
 * What it does:
 *   - Sets playbackUrl on every VIDEO-type course lecture that currently has
 *     no playbackUrl (round-robins across three public HLS test streams)
 *   - Updates the one seeded LIVE live session's ivsPlaybackUrl to a real HLS
 *   - Updates the seeded ENDED session's recordingUrl to a real HLS
 *   - Updates help videos' muxPlaybackId to Mux's public test playback ID
 *
 * Safe to re-run — only touches rows whose URLs are null or match the old
 * fake seed values.
 *
 * Usage:
 *   npx ts-node -r tsconfig-paths/register src/database/add-test-videos.ts
 *
 * Or add to package.json scripts:
 *   "seed:videos": "npx ts-node -r tsconfig-paths/register src/database/add-test-videos.ts"
 */

import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';

dotenv.config();

// ─── Public HLS test URLs ────────────────────────────────────────────────────

const HLS_TEST_URLS = [
  'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  'https://test-streams.mux.dev/pts_shift/master.m3u8',
  'https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8',
];

// ─── Data source ─────────────────────────────────────────────────────────────
// No entities registered — we use raw SQL only, so no metadata is needed.

const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false,
  synchronize: false,
  logging: false,
  entities: [],
});

// ─── Main ────────────────────────────────────────────────────────────────────

async function patch() {
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║  Adding test video URLs                          ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  await AppDataSource.initialize();

  // ── 1. Course lectures ──────────────────────────────────────────────────────
  // CourseLecture stores playbackUrl in the column named `mux_playback_id`
  // (kept for DB backwards-compat; see course-lecture.entity.ts).
  //
  // Round-robin across the three test URLs by taking the row's index in a
  // stable ordering. Only touch video-type lectures with no playbackUrl.
  const lectureResult = await AppDataSource.query(
    `
    WITH ranked AS (
      SELECT
        id,
        (ROW_NUMBER() OVER (ORDER BY "createdAt") - 1) % 3 AS bucket
      FROM course_lectures
      WHERE type = 'video' AND mux_playback_id IS NULL
    )
    UPDATE course_lectures cl
    SET mux_playback_id = CASE ranked.bucket
      WHEN 0 THEN $1
      WHEN 1 THEN $2
      ELSE        $3
    END
    FROM ranked
    WHERE cl.id = ranked.id
    RETURNING cl.id
    `,
    HLS_TEST_URLS,
  );
  console.log(`  ✓  ${lectureResult.length} course lecture(s) updated with playbackUrl`);

  // ── 2. Live session — stale seeded ivsPlaybackUrl ───────────────────────────
  // Column `ivsPlaybackUrl` is camelCase (TypeORM default). Must be quoted.
  const liveResult = await AppDataSource.query(
    `
    UPDATE live_sessions
    SET "ivsPlaybackUrl" = $1
    WHERE "ivsPlaybackUrl" LIKE '%fcc3ddae59ed.us-east-1.playback.live-video.net%'
    RETURNING id
    `,
    [HLS_TEST_URLS[0]],
  );
  console.log(`  ✓  ${liveResult.length} live session(s) updated with ivsPlaybackUrl`);

  // ── 3. Ended session recording URL ──────────────────────────────────────────
  const endedResult = await AppDataSource.query(
    `
    UPDATE live_sessions
    SET "recordingUrl" = $1
    WHERE "recordingUrl" LIKE '%wonder-woman.s3.us-east-1.amazonaws.com/ivs/recordings/seed%'
    RETURNING id
    `,
    [HLS_TEST_URLS[1]],
  );
  console.log(`  ✓  ${endedResult.length} ended session(s) updated with recordingUrl`);

  // ── 4. Help videos ──────────────────────────────────────────────────────────
  const helpResult = await AppDataSource.query(
    `
    UPDATE help_videos
    SET "muxPlaybackId" = 'x36xhzz'
    WHERE "muxPlaybackId" = 'DS00Spx1CV902MCtPj5WknGlR102V5HFkDe'
    RETURNING id
    `,
  );
  console.log(`  ✓  ${helpResult.length} help video(s) updated with playable muxPlaybackId`);

  await AppDataSource.destroy();

  console.log('\n  Done. Reload any open course/session pages to see video.\n');
}

patch().catch((err) => {
  console.error('\n  Patch failed:\n', err);
  process.exit(1);
});