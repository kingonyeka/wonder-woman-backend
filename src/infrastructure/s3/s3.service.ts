import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { extname } from 'path';

// Return shape mirrors Cloudinary's UploadApiResponse so that every
// consumer call site (users, courses, community, live-sessions) keeps
// working without changes. Only the fields that the consumers actually
// read are populated here.
export interface IS3UploadResponse {
  secure_url: string;
  public_id: string;
  resource_type: 'image' | 'video' | 'raw';
}

// 10 MB default cap on uploads — prevents abuse since S3 (unlike
// Cloudinary) doesn't auto-resize. The frontend uses Next.js Image to
// resize on the fly, but we still don't want 50 MB avatars sitting in
// the bucket.
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

@Injectable()
export class S3Service {
  private readonly logger = new Logger(S3Service.name);
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly region: string;

  constructor(private config: ConfigService) {
    this.region = this.config.get<string>('s3.region') ?? 'us-east-1';
    this.bucket = this.config.get<string>('s3.bucket') ?? '';
    this.client = new S3Client({ region: this.region });

    if (!this.bucket) {
      this.logger.warn('S3_BUCKET_NAME is not set — uploads will fail');
    }
  }

  // ─── Core upload helper ───────────────────────────────────────────────────

  private async upload(
    file: Express.Multer.File,
    folder: string,
    resourceType: 'image' | 'video' | 'raw',
    overrideKey?: string,
  ): Promise<IS3UploadResponse> {
    if (!file || !file.buffer) {
      throw new BadRequestException('No file provided');
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException(
        `File too large. Max size is ${MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB`,
      );
    }

    const ext = extname(file.originalname || '').toLowerCase();
    const key =
      overrideKey ??
      `${folder}/${randomUUID()}${ext}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );

    const secureUrl = `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;

    return {
      secure_url: secureUrl,
      public_id: key,
      resource_type: resourceType,
    };
  }

  // ─── Public upload methods (mirror CloudinaryService) ─────────────────────

  async uploadAvatar(file: Express.Multer.File): Promise<IS3UploadResponse> {
    return this.upload(file, 'avatars', 'image');
  }

  async uploadCourseThumbnail(
    file: Express.Multer.File,
  ): Promise<IS3UploadResponse> {
    return this.upload(file, 'courses/thumbnails', 'image');
  }

  async uploadIcon(file: Express.Multer.File): Promise<string> {
    const result = await this.upload(file, 'icons', 'image');
    return result.secure_url;
  }

  async uploadResource(file: Express.Multer.File): Promise<IS3UploadResponse> {
    return this.upload(file, 'courses/resources', 'raw');
  }

  async uploadCertificate(
    file: Express.Multer.File,
    userId: string,
    courseId: string,
  ): Promise<string> {
    // Stable key so re-uploads overwrite the previous certificate.
    const ext = extname(file.originalname || '.pdf').toLowerCase() || '.pdf';
    const key = `certificates/${userId}-${courseId}${ext}`;
    const result = await this.upload(file, 'certificates', 'raw', key);
    return result.secure_url;
  }

  async uploadPromoVideo(
    file: Express.Multer.File,
  ): Promise<IS3UploadResponse> {
    return this.upload(file, 'courses/promos', 'video');
  }

  // ─── Delete ───────────────────────────────────────────────────────────────

  async deleteFile(
    publicId: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _resourceType: 'image' | 'video' | 'raw' = 'image',
  ): Promise<void> {
    if (!publicId) return;

    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: publicId,
        }),
      );
    } catch (err) {
      this.logger.warn(
        `Failed to delete S3 object ${publicId}: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  }

  // ─── URL → key helper (parity with Cloudinary's extractPublicId) ──────────

  extractPublicId(url: string): string {
    // S3 URLs look like:
    //   https://wonder-woman.s3.us-east-1.amazonaws.com/avatars/abc.png
    // The key is everything after the bucket domain.
    try {
      const u = new URL(url);
      return u.pathname.replace(/^\//, '');
    } catch {
      return '';
    }
  }
}
