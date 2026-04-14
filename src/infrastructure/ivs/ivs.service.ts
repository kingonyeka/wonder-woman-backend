import {
  Injectable,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  IvsClient,
  CreateChannelCommand,
  DeleteChannelCommand,
  StopStreamCommand,
  GetStreamCommand,
  ChannelLatencyMode,
  ChannelType,
} from '@aws-sdk/client-ivs';

export interface IvsLiveStreamResult {
  /** IVS channel ARN — stored as ivsChannelArn on the entity */
  liveStreamId: string;
  /** RTMPS ingest endpoint — what OBS / the broadcaster connects to */
  ingestEndpoint: string;
  /** The secret key appended to the ingest endpoint */
  streamKey: string;
  /** Stream-key ARN — stored separately so we can delete it later */
  streamKeyArn: string;
  /** IVS HLS playback URL — already a full .m3u8 URL */
  playbackUrl: string;
}

@Injectable()
export class IvsService {
  private readonly client: IvsClient;
  private readonly logger = new Logger(IvsService.name);

  constructor(private readonly config: ConfigService) {
    this.client = new IvsClient({
      region: this.config.get<string>('ivs.region') ?? 'us-east-1',
      // Credentials are picked up from the environment automatically
      // (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY or the instance role).
    });
  }

  // ─── Create a live stream (IVS channel + stream key) ─────────────────────────

  async createLiveStream(title: string): Promise<IvsLiveStreamResult> {
    const recordingConfigArn = this.config.get<string>(
      'ivs.recordingConfigArn',
    );

    const cmd = new CreateChannelCommand({
      name: title.slice(0, 128),
      latencyMode: ChannelLatencyMode.LowLatency,
      type: ChannelType.StandardChannelType,
      ...(recordingConfigArn ? { recordingConfigurationArn: recordingConfigArn } : {}),
    });

    const result = await this.client.send(cmd);

    const channel   = result.channel;
    const streamKey = result.streamKey;

    if (!channel?.arn || !channel.ingestEndpoint || !channel.playbackUrl) {
      throw new InternalServerErrorException(
        'IVS did not return expected channel fields',
      );
    }

    if (!streamKey?.value || !streamKey.arn) {
      throw new InternalServerErrorException(
        'IVS did not return a stream key',
      );
    }

    this.logger.log(`IVS channel created — arn: ${channel.arn}`);

    return {
      liveStreamId:   channel.arn,
      ingestEndpoint: channel.ingestEndpoint,
      streamKey:      streamKey.value,
      streamKeyArn:   streamKey.arn,
      // IVS returns the full m3u8 URL directly on channel.playbackUrl
      playbackUrl:    channel.playbackUrl,
    };
  }

  // ─── End a live stream (stop the active stream on the channel) ───────────────

  async endLiveStream(channelArn: string): Promise<void> {
    try {
      await this.client.send(new StopStreamCommand({ channelArn }));
      this.logger.log(`IVS stream stopped — channel: ${channelArn}`);
    } catch (err: any) {
      // IVS throws StreamUnavailableException if nobody is streaming;
      // treat that as success (stream was already stopped / never started).
      if (err?.name === 'StreamUnavailableException') {
        this.logger.warn(
          `IVS StopStream: no active stream on channel ${channelArn} — ignoring`,
        );
        return;
      }
      throw err;
    }
  }

  // ─── Delete a channel entirely (used when a session is cancelled) ────────────

  async deleteLiveStream(channelArn: string): Promise<void> {
    await this.client.send(new DeleteChannelCommand({ arn: channelArn }));
    this.logger.log(`IVS channel deleted — arn: ${channelArn}`);
  }

  // ─── Get live stream status ───────────────────────────────────────────────────

  async getLiveStreamStatus(channelArn: string): Promise<{
    status: string;
    isActive: boolean;
  }> {
    try {
      const result = await this.client.send(
        new GetStreamCommand({ channelArn }),
      );
      const state = result.stream?.state ?? 'UNKNOWN';
      return { status: state, isActive: state === 'LIVE' };
    } catch (err: any) {
      if (err?.name === 'StreamUnavailableException') {
        return { status: 'OFFLINE', isActive: false };
      }
      throw err;
    }
  }
}