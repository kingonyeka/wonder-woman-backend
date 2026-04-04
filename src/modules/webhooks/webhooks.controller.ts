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
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { OrdersService } from '../orders/order.service';

@Controller('webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(
    private readonly config: ConfigService,
    private readonly ordersService: OrdersService,

    @InjectRepository(CourseLecture)
    private lectureRepo: Repository<CourseLecture>,

    @InjectRepository(LiveSession)
    private sessionRepo: Repository<LiveSession>,

    @InjectRepository(Order)
    private orderRepo: Repository<Order>,
  ) {}

  // ─── Mux Webhook ─────────────────────────────────────────────────────────────
  // POST /webhooks/mux
  // Handles: video.asset.ready (lecture video ready) + video.live_stream.recording.ready

  @Post('mux')
  @HttpCode(HttpStatus.OK)
  async handleMuxWebhook(
    @Req() req: any,
    @Headers('mux-signature') signature: string,
    @Body() body: any,
  ) {
    const webhookSecret = this.config.get<string>('MUX_WEBHOOK_SECRET');
    if (webhookSecret) {
      const rawBody: Buffer = req.rawBody ?? Buffer.from(JSON.stringify(body));
      this.verifyMuxSignature(rawBody, signature, webhookSecret);
    }

    const eventType: string = body?.type;
    const data = body?.data;

    this.logger.log(`Mux webhook received: ${eventType}`);

    switch (eventType) {
      case 'video.asset.ready':
        await this.handleVideoAssetReady(data);
        break;

      case 'video.live_stream.recording.ready':
        await this.handleRecordingReady(data);
        break;

      default:
        this.logger.debug(`Unhandled Mux event: ${eventType}`);
    }

    return { received: true };
  }

  private async handleVideoAssetReady(data: any): Promise<void> {
    const uploadId: string = data?.upload_id;
    const assetId: string = data?.id;
    const duration: number = Math.round(data?.duration ?? 0);
    const playbackId: string = data?.playback_ids?.[0]?.id;

    if (!uploadId || !playbackId) {
      this.logger.warn('Mux video.asset.ready missing uploadId or playbackId');
      return;
    }

    // Find the lecture that was waiting for this upload
    const lecture = await this.lectureRepo.findOne({
      where: { muxAssetId: uploadId },
    });

    if (!lecture) {
      this.logger.warn(`No lecture found for Mux upload: ${uploadId}`);
      return;
    }

    lecture.muxAssetId = assetId;
    lecture.muxPlaybackId = playbackId;
    lecture.durationSeconds = duration;
    await this.lectureRepo.save(lecture);

    this.logger.log(`Lecture ${lecture.id} video ready — playbackId: ${playbackId}`);
  }

  private async handleRecordingReady(data: any): Promise<void> {
    const liveStreamId: string = data?.live_stream_id;
    const assetId: string = data?.id;

    if (!liveStreamId || !assetId) {
      this.logger.warn('Mux recording.ready missing live_stream_id or asset id');
      return;
    }

    const session = await this.sessionRepo.findOne({
      where: { muxLiveStreamId: liveStreamId },
    });

    if (!session) {
      this.logger.warn(`No live session found for Mux stream: ${liveStreamId}`);
      return;
    }

    session.muxAssetId = assetId;
    session.status = LiveSessionStatus.ENDED;
    await this.sessionRepo.save(session);

    this.logger.log(`Live session ${session.id} recording ready — assetId: ${assetId}`);
  }

  private verifyMuxSignature(rawBody: Buffer, signature: string, secret: string): void {
    if (!signature) throw new BadRequestException('Missing Mux-Signature header');

    // Mux signature format: "t=<timestamp>,v1=<hash>"
    const parts = signature.split(',');
    const timestamp = parts.find((p) => p.startsWith('t='))?.split('=')[1];
    const v1 = parts.find((p) => p.startsWith('v1='))?.split('=')[1];

    if (!timestamp || !v1) throw new BadRequestException('Invalid Mux-Signature format');

    const payload = `${timestamp}.${rawBody.toString()}`;
    const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');

    if (!crypto.timingSafeEqual(Buffer.from(v1), Buffer.from(expected))) {
      throw new BadRequestException('Invalid Mux webhook signature');
    }
  }

  // ─── PayPal Webhook ──────────────────────────────────────────────────────────
  // POST /webhooks/paypal
  // Handles: PAYMENT.CAPTURE.COMPLETED

  @Post('paypal')
  @HttpCode(HttpStatus.OK)
  async handlePayPalWebhook(
    @Headers('paypal-transmission-id') transmissionId: string,
    @Headers('paypal-transmission-time') transmissionTime: string,
    @Headers('paypal-cert-url') certUrl: string,
    @Headers('paypal-auth-algo') authAlgo: string,
    @Headers('paypal-transmission-sig') transmissionSig: string,
    @Body() body: any,
  ) {
    const eventType: string = body?.event_type;
    this.logger.log(`PayPal webhook received: ${eventType}`);

    if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
      await this.handlePayPalCaptureCompleted(body);
    } else {
      this.logger.debug(`Unhandled PayPal event: ${eventType}`);
    }

    return { received: true };
  }

  private async handlePayPalCaptureCompleted(body: any): Promise<void> {
    // The PayPal order ID is in the resource's supplementary_data or custom_id
    const paypalOrderId: string =
      body?.resource?.supplementary_data?.related_ids?.order_id ??
      body?.resource?.custom_id;

    if (!paypalOrderId) {
      this.logger.warn('PayPal capture completed — could not extract order ID');
      return;
    }

    // Find our internal order by paypalOrderId stored in paymentReference
    const order = await this.orderRepo.findOne({
      where: { paymentReference: paypalOrderId, status: OrderStatus.PENDING },
      relations: ['user', 'user.profile', 'items', 'items.course', 'items.course.instructor', 'items.course.instructor.profile'],
    });

    if (!order) {
      this.logger.warn(`No pending order found for PayPal order: ${paypalOrderId}`);
      return;
    }

    await this.ordersService.completeOrderById(order.id);
    this.logger.log(`Order ${order.orderNumber} completed via PayPal webhook`);
  }
}
