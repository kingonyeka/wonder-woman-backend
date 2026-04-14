import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  MediaConvertClient,
  CreateJobCommand,
  GetJobCommand,
  JobStatus,
} from '@aws-sdk/client-mediaconvert';
import {
  S3Client,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { extname } from 'path';

export interface SubmitLectureJobResult {
  /** MediaConvert job ID */
  jobId: string;
  /** S3 key of the raw uploaded file */
  s3Key: string;
}

@Injectable()
export class MediaConvertService {
  private readonly mcClient: MediaConvertClient;
  private readonly s3Client: S3Client;
  private readonly logger = new Logger(MediaConvertService.name);

  private readonly region:       string;
  private readonly bucket:       string;
  private readonly roleArn:      string;
  private readonly inputPrefix:  string;
  private readonly outputPrefix: string;

  constructor(private readonly config: ConfigService) {
    this.region       = this.config.get<string>('mediaconvert.region')       ?? 'us-east-1';
    this.bucket       = this.config.get<string>('mediaconvert.bucket')       ?? 'wonder-woman';
    this.roleArn      = this.config.get<string>('mediaconvert.roleArn')      ?? '';
    this.inputPrefix  = this.config.get<string>('mediaconvert.inputPrefix')  ?? 'lectures/raw';
    this.outputPrefix = this.config.get<string>('mediaconvert.outputPrefix') ?? 'lectures/hls';

    const endpoint = this.config.get<string>('mediaconvert.endpoint');

    this.mcClient = new MediaConvertClient({
      region: this.region,
      // MediaConvert requires its account-specific endpoint
      ...(endpoint ? { endpoint } : {}),
    });

    this.s3Client = new S3Client({ region: this.region });
  }

  // ─── Upload raw MP4 to S3 ─────────────────────────────────────────────────────

  async uploadRawVideo(
    file: Express.Multer.File,
    lectureId: string,
  ): Promise<string> {
    const ext    = extname(file.originalname) || '.mp4';
    const s3Key  = `${this.inputPrefix}/${lectureId}/${randomUUID()}${ext}`;

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket:      this.bucket,
        Key:         s3Key,
        Body:        file.buffer,
        ContentType: file.mimetype || 'video/mp4',
      }),
    );

    this.logger.log(`Raw lecture video uploaded to s3://${this.bucket}/${s3Key}`);
    return s3Key;
  }

  // ─── Submit MediaConvert HLS transcode job ────────────────────────────────────

  async submitHlsJob(
    s3Key: string,
    lectureId: string,
  ): Promise<string> {
    if (!this.roleArn) {
      throw new InternalServerErrorException(
        'MEDIACONVERT_ROLE_ARN is not configured',
      );
    }

    const inputS3Uri  = `s3://${this.bucket}/${s3Key}`;
    // Output destination — MediaConvert appends the stream name + extension
    const outputS3Uri = `s3://${this.bucket}/${this.outputPrefix}/${lectureId}/`;

    const command = new CreateJobCommand({
      Role: this.roleArn,
      // userMetadata is passed through to EventBridge so the webhook can
      // identify which lecture this job belongs to.
      UserMetadata: { lectureId },
      Settings: {
        Inputs: [
          {
            FileInput: inputS3Uri,
            AudioSelectors: {
              'Audio Selector 1': { DefaultSelection: 'DEFAULT' },
            },
          },
        ],
        OutputGroups: [
          {
            Name: 'Apple HLS',
            OutputGroupSettings: {
              Type: 'HLS_GROUP_SETTINGS',
              HlsGroupSettings: {
                Destination: outputS3Uri,
                SegmentLength: 6,
                MinSegmentLength: 0,
              },
            },
            Outputs: [
              // ── 1080p ──────────────────────────────────────────────────────
              {
                NameModifier: '_1080p',
                ContainerSettings: { Container: 'M3U8' },
                VideoDescription: {
                  Width:  1920,
                  Height: 1080,
                  CodecSettings: {
                    Codec: 'H_264',
                    H264Settings: {
                      Bitrate:        5000000,
                      RateControlMode: 'CBR',
                      CodecProfile:   'HIGH',
                      CodecLevel:     'AUTO',
                    },
                  },
                },
                AudioDescriptions: [
                  {
                    CodecSettings: {
                      Codec: 'AAC',
                      AacSettings: { Bitrate: 128000, SampleRate: 48000 },
                    },
                  },
                ],
              },
              // ── 720p ───────────────────────────────────────────────────────
              {
                NameModifier: '_720p',
                ContainerSettings: { Container: 'M3U8' },
                VideoDescription: {
                  Width:  1280,
                  Height: 720,
                  CodecSettings: {
                    Codec: 'H_264',
                    H264Settings: {
                      Bitrate:        3000000,
                      RateControlMode: 'CBR',
                      CodecProfile:   'MAIN',
                      CodecLevel:     'AUTO',
                    },
                  },
                },
                AudioDescriptions: [
                  {
                    CodecSettings: {
                      Codec: 'AAC',
                      AacSettings: { Bitrate: 128000, SampleRate: 48000 },
                    },
                  },
                ],
              },
              // ── 480p ───────────────────────────────────────────────────────
              {
                NameModifier: '_480p',
                ContainerSettings: { Container: 'M3U8' },
                VideoDescription: {
                  Width:  854,
                  Height: 480,
                  CodecSettings: {
                    Codec: 'H_264',
                    H264Settings: {
                      Bitrate:        1500000,
                      RateControlMode: 'CBR',
                      CodecProfile:   'MAIN',
                      CodecLevel:     'AUTO',
                    },
                  },
                },
                AudioDescriptions: [
                  {
                    CodecSettings: {
                      Codec: 'AAC',
                      AacSettings: { Bitrate: 96000, SampleRate: 48000 },
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    });

    const result = await this.mcClient.send(command);
    const jobId  = result.Job?.Id;

    if (!jobId) {
      throw new InternalServerErrorException(
        'MediaConvert did not return a job ID',
      );
    }

    this.logger.log(`MediaConvert job submitted — id: ${jobId}, lectureId: ${lectureId}`);
    return jobId;
  }

  // ─── Upload + submit in one call ──────────────────────────────────────────────

  async uploadAndTranscode(
    file: Express.Multer.File,
    lectureId: string,
  ): Promise<SubmitLectureJobResult> {
    const s3Key = await this.uploadRawVideo(file, lectureId);
    const jobId = await this.submitHlsJob(s3Key, lectureId);
    return { jobId, s3Key };
  }

  // ─── Poll job status (optional — mainly for debugging) ────────────────────────

  async getJobStatus(jobId: string): Promise<{ status: JobStatus; progress: number }> {
    const result = await this.mcClient.send(new GetJobCommand({ Id: jobId }));
    return {
      status:   result.Job?.Status ?? JobStatus.SUBMITTED,
      progress: result.Job?.JobPercentComplete ?? 0,
    };
  }
}
