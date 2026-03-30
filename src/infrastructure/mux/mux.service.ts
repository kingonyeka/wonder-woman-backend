import {
  Injectable,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Mux from '@mux/mux-node';

@Injectable()
export class MuxService {
  private mux: Mux;
  private readonly logger = new Logger(MuxService.name);

  constructor(private config: ConfigService) {
    this.mux = new Mux({
      tokenId: this.config.get<string>('mux.tokenId'),
      tokenSecret: this.config.get<string>('mux.tokenSecret'),
    });
  }

  // ─── helper to safely extract playback id ────────────────────────
  private extractPlaybackId(playbackIds: { id: string }[] | undefined): string {
    const id = playbackIds?.[0]?.id;
    if (!id)
      throw new InternalServerErrorException(
        'Mux did not return a playback ID',
      );
    return id;
  }

  // ─── upload a video from a URL ────────────────────────────────────
  async uploadVideo(url: string): Promise<{
    assetId: string;
    playbackId: string;
  }> {
    const asset = await this.mux.video.assets.create({
      inputs: [{ url }], // ← was 'input', now 'inputs'
      playback_policy: ['public'],
      mp4_support: 'standard',
    });

    const playbackId = this.extractPlaybackId(asset.playback_ids);
    this.logger.log(`Video uploaded to Mux — asset: ${asset.id}`);

    return {
      assetId: asset.id,
      playbackId,
    };
  }

  // ─── create direct upload URL (for large files) ───────────────────
  async createDirectUpload(): Promise<{
    uploadId: string;
    uploadUrl: string;
  }> {
    const upload = await this.mux.video.uploads.create({
      cors_origin: '*',
      new_asset_settings: {
        playback_policy: ['public'],
        mp4_support: 'standard',
      },
    });

    return {
      uploadId: upload.id,
      uploadUrl: upload.url,
    };
  }

  // ─── get asset details ────────────────────────────────────────────
  async getAsset(assetId: string): Promise<{
    status: string;
    duration: number;
    thumbnailUrl: string;
    playbackId: string;
  }> {
    const asset = await this.mux.video.assets.retrieve(assetId);
    const playbackId = this.extractPlaybackId(asset.playback_ids);

    return {
      status: asset.status,
      duration: asset.duration ?? 0,
      thumbnailUrl: `https://image.mux.com/${playbackId}/thumbnail.jpg`,
      playbackId,
    };
  }

  // ─── get playback URL ─────────────────────────────────────────────
  getPlaybackUrl(playbackId: string): string {
    return `https://stream.mux.com/${playbackId}.m3u8`;
  }

  // ─── get thumbnail URL ────────────────────────────────────────────
  getThumbnailUrl(playbackId: string, time: number = 0): string {
    return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=${time}`;
  }

  // ─── delete a video asset ─────────────────────────────────────────
  async deleteVideo(assetId: string): Promise<void> {
    await this.mux.video.assets.delete(assetId);
    this.logger.log(`Video deleted from Mux — asset: ${assetId}`);
  }

  // ─── create live stream ───────────────────────────────────────────
  async createLiveStream(title: string): Promise<{
    liveStreamId: string;
    streamKey: string;
    playbackId: string;
    playbackUrl: string;
  }> {
    const liveStream = await this.mux.video.liveStreams.create({
      playback_policy: ['public'],
      new_asset_settings: {
        playback_policy: ['public'],
      },
    });

    const playbackId = this.extractPlaybackId(liveStream.playback_ids);
    this.logger.log(`Live stream created — id: ${liveStream.id}`);

    return {
      liveStreamId: liveStream.id,
      streamKey: liveStream.stream_key,
      playbackId,
      playbackUrl: `https://stream.mux.com/${playbackId}.m3u8`,
    };
  }

  // ─── get live stream status ───────────────────────────────────────
  async getLiveStreamStatus(liveStreamId: string): Promise<{
    status: string;
    isActive: boolean;
  }> {
    const liveStream = await this.mux.video.liveStreams.retrieve(liveStreamId);
    return {
      status: liveStream.status,
      isActive: liveStream.status === 'active',
    };
  }

  // ─── end a live stream ────────────────────────────────────────────
  async endLiveStream(liveStreamId: string): Promise<void> {
    await this.mux.video.liveStreams.disable(liveStreamId);
    this.logger.log(`Live stream ended — id: ${liveStreamId}`);
  }

  // ─── delete a live stream ─────────────────────────────────────────
  async deleteLiveStream(liveStreamId: string): Promise<void> {
    await this.mux.video.liveStreams.delete(liveStreamId);
    this.logger.log(`Live stream deleted — id: ${liveStreamId}`);
  }
}
