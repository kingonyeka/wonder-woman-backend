import {
  Controller,
  Post,
  Headers,
  Body,
  Req,
  HttpCode,
  HttpStatus,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'crypto';

import { CourseLecture } from '../courses/entities/course-lecture.entity';
import { LiveSession, LiveSessionStatus } from '../live-sessions/entities/live-session.entity';
import { Order } from '../orders/entities/order.entity';
import { OrdersService } from '../orders/order.service';
import { LiveSessionsService } from '../live-sessions/live-session.service';

@Controller('webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(
    private readonly config: ConfigService,
    private readonly ordersService: OrdersService,
    private readonly liveSessionsService: LiveSessionsService,

    @InjectRepository(CourseLecture)
    private lectureRepo: Repository<CourseLecture>,

    @InjectRepository(Order)
    private orderRepo: Repository<Order>,
  ) {}

  // ─── IVS Recording Webhook ────────────────────────────────────────────────────
  // POST /webhooks/ivs
  //
  // IVS delivers recording events via Amazon EventBridge → an HTTP endpoint
  // you configure in EventBridge targets (or directly via an SNS topic → HTTP).
  //
  // The event shape we care about:
  //   {
  //     "version": "0",
  //     "source": "aws.ivs",
  //     "detail-type": "IVS Recording State Change",
  //     "detail": {
  //       "recording_status": "Recording End",
  //       "channel_name": "...",
  //       "channel_arn": "arn:aws:ivs:...",
  //       "recording_s3_bucket_name": "wonder-woman",
  //       "recording_s3_key_prefix": "ivs/recordings/<channel>/<stream>/<date>/",
  //       ...
  //     }
  //   }
  //
  // Security: EventBridge HTTP targets can add a shared-secret header.
  // Set IVS_WEBHOOK_SECRET in env and pass it as X-IVS-Secret from EventBridge.

  @Post('ivs')
  @HttpCode(HttpStatus.OK)
  async handleIvsWebhook(
    @Req() req: any,
    @Headers('x-ivs-secret') secret: string,
    @Body() body: any,
  ) {
    // Optional shared-secret verification
    const expectedSecret = this.config.get<string>('IVS_WEBHOOK_SECRET');
    if (expectedSecret && secret !== expectedSecret) {
      throw new BadRequestException('Invalid IVS webhook secret');
    }

    // EventBridge wraps the event; support both direct POST and SNS-wrapped
    const event   = body?.Message ? JSON.parse(body.Message) : body;
    const source  = event?.source;
    const detail  = event?.detail;
    const type    = event?.['detail-type'];

    this.logger.log(`IVS webhook received: ${type ?? 'unknown'}`);

    // ── SNS subscription confirmation (fired once when you first subscribe) ──
    if (body?.Type === 'SubscriptionConfirmation') {
      this.logger.log('SNS SubscriptionConfirmation — acknowledge and ignore');
      return { received: true };
    }

    if (source !== 'aws.ivs') {
      this.logger.debug(`Non-IVS event source: ${source} — ignoring`);
      return { received: true };
    }

    if (type === 'IVS Recording State Change') {
      await this.handleIvsRecordingStateChange(detail);
    } else {
      this.logger.debug(`Unhandled IVS event type: ${type}`);
    }

    return { received: true };
  }

  private async handleIvsRecordingStateChange(detail: any): Promise<void> {
    const status     = detail?.recording_status as string | undefined;
    const channelArn = detail?.channel_arn as string | undefined;
    const s3Bucket   = detail?.recording_s3_bucket_name as string | undefined;
    const s3Key      = detail?.recording_s3_key_prefix as string | undefined;

    this.logger.log(
      `IVS recording state: ${status} — channel: ${channelArn}`,
    );

    // We only care about "Recording End" — that's when the HLS playlist is ready
    if (status !== 'Recording End') return;

    if (!channelArn || !s3Bucket || !s3Key) {
      this.logger.warn(
        'IVS Recording End event missing channelArn / s3Bucket / s3Key',
      );
      return;
    }

    // IVS writes the master playlist at: <s3KeyPrefix>media/hls/master.m3u8
    const region = this.config.get<string>('AWS_REGION') ?? 'us-east-1';
    const recordingUrl = `https://${s3Bucket}.s3.${region}.amazonaws.com/${s3Key}media/hls/master.m3u8`;

    await this.liveSessionsService.setRecordingUrl(channelArn, recordingUrl);

    this.logger.log(
      `Live session recording URL set — channel: ${channelArn} → ${recordingUrl}`,
    );
  }

  // ─── MediaConvert Webhook ─────────────────────────────────────────────────────
  // POST /webhooks/mediaconvert
  //
  // EventBridge rule: source = "aws.mediaconvert", detail-type = "MediaConvert Job State Change"
  // We look for status = "COMPLETE" and find the lecture by the job's userMetadata.lectureId.
  //
  // MediaConvert job UserMetadata must include:  { "lectureId": "<uuid>" }
  // The output HLS manifest is at the S3 path you configure in the job template.

  @Post('mediaconvert')
  @HttpCode(HttpStatus.OK)
  async handleMediaConvertWebhook(
    @Req() req: any,
    @Headers('x-mediaconvert-secret') secret: string,
    @Body() body: any,
  ) {
    const expectedSecret = this.config.get<string>('MEDIACONVERT_WEBHOOK_SECRET');
    if (expectedSecret && secret !== expectedSecret) {
      throw new BadRequestException('Invalid MediaConvert webhook secret');
    }

    // Support both direct EventBridge POST and SNS-wrapped delivery
    const event  = body?.Message ? JSON.parse(body.Message) : body;
    const detail = event?.detail;

    if (body?.Type === 'SubscriptionConfirmation') {
      this.logger.log('SNS SubscriptionConfirmation (MediaConvert) — acknowledge');
      return { received: true };
    }

    const status    = detail?.status as string | undefined;
    const lectureId = detail?.userMetadata?.lectureId as string | undefined;

    this.logger.log(`MediaConvert job state: ${status} — lectureId: ${lectureId}`);

    if (status === 'COMPLETE') {
      await this.handleMediaConvertComplete(detail, lectureId);
    } else if (status === 'ERROR') {
      this.logger.warn(
        `MediaConvert job failed — lectureId: ${lectureId} — error: ${detail?.errorMessage}`,
      );
    }

    return { received: true };
  }

  private async handleMediaConvertComplete(
    detail: any,
    lectureId: string | undefined,
  ): Promise<void> {
    if (!lectureId) {
      this.logger.warn('MediaConvert COMPLETE event missing userMetadata.lectureId');
      return;
    }

    const lecture = await this.lectureRepo.findOne({ where: { id: lectureId } });
    if (!lecture) {
      this.logger.warn(`No lecture found for lectureId: ${lectureId}`);
      return;
    }

    // Extract the HLS manifest URL from the job output groups.
    // MediaConvert puts the output in outputGroupDetails[].outputDetails[].outputFilePaths
    const outputGroups: any[] = detail?.outputGroupDetails ?? [];
    let playbackUrl: string | undefined;
    let durationSeconds = 0;

    for (const group of outputGroups) {
      for (const output of group?.outputDetails ?? []) {
        const paths: string[] = output?.outputFilePaths ?? [];
        const hlsManifest = paths.find((p: string) => p.endsWith('.m3u8'));
        if (hlsManifest) {
          // Convert S3 URI (s3://bucket/key) to HTTPS URL
          playbackUrl = hlsManifest.replace(
            /^s3:\/\/([^/]+)\/(.+)$/,
            (_, bucket, key) => {
              const region = this.config.get<string>('AWS_REGION') ?? 'us-east-1';
              return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
            },
          );
          break;
        }
      }
      if (playbackUrl) break;
    }

    // Duration is available on the input detail
    if (detail?.inputDetails?.[0]?.video?.[0]?.durationInMs) {
      durationSeconds = Math.round(detail.inputDetails[0].video[0].durationInMs / 1000);
    }

    if (!playbackUrl) {
      this.logger.warn(
        `MediaConvert COMPLETE for lecture ${lectureId} but no HLS manifest found in output`,
      );
      return;
    }

    lecture.playbackUrl = playbackUrl;
    if (durationSeconds > 0) lecture.durationSeconds = durationSeconds;
    await this.lectureRepo.save(lecture);

    this.logger.log(
      `Lecture ${lectureId} transcoding complete — playbackUrl: ${playbackUrl}`,
    );
  }

  // ─── Mollie Webhook ──────────────────────────────────────────────────────────
  // POST /webhooks/mollie
  // Unchanged — Mollie sends the payment ID in the request body as `id`.

  @Post('mollie')
  @HttpCode(HttpStatus.OK)
  async handleMollieWebhook(@Body() body: { id?: string }) {
    const paymentId = body?.id;
    this.logger.log(`Mollie webhook received for payment: ${paymentId}`);

    if (!paymentId) {
      this.logger.warn('Mollie webhook missing payment id');
      return { received: true };
    }

    const order = await this.orderRepo.findOne({
      where: { paymentReference: paymentId },
    });

    if (!order) {
      this.logger.warn(`No order found for Mollie payment: ${paymentId}`);
      return { received: true };
    }

    try {
      await this.ordersService.confirmMolliePayment(order.id);
      this.logger.log(`Order ${order.orderNumber} processed via Mollie webhook`);
    } catch (err) {
      this.logger.error(
        `Mollie webhook processing failed for ${order.orderNumber}`,
        err instanceof Error ? err.message : String(err),
      );
    }

    return { received: true };
  }
}
