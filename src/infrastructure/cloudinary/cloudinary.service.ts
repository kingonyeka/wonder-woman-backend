import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  constructor(private config: ConfigService) {
    cloudinary.config({
      cloud_name: this.config.get<string>('cloudinary.cloudName'),
      api_key: this.config.get<string>('cloudinary.apiKey'),
      api_secret: this.config.get<string>('cloudinary.apiSecret'),
    });
  }

  // ─── core upload helper ───────────────────────────────────────────

  private upload(
    file: Express.Multer.File,
    folder: string,
    resourceType: 'image' | 'video' | 'raw' | 'auto',
    options: Record<string, any> = {},
  ): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: `wws/${folder}`,
            resource_type: resourceType,
            ...options,
          },
          (error, result) => {
            if (error) return reject(error);
            if (!result)
              return reject(new Error('Upload failed — no result returned'));
            resolve(result);
          },
        )
        .end(file.buffer);
    });
  }

  // ─── avatars ──────────────────────────────────────────────────────

  /**
   * Returns the full UploadApiResponse so callers can store
   * both secure_url AND public_id — public_id is needed later
   * to delete or replace the avatar without orphaning old files.
   */
  async uploadAvatar(file: Express.Multer.File): Promise<UploadApiResponse> {
    return this.upload(file, 'avatars', 'image', {
      transformation: [
        { width: 400, height: 400, crop: 'fill', gravity: 'face' },
      ],
    });
  }

  // ─── course thumbnails ────────────────────────────────────────────

  /**
   * Returns full result so callers can store public_id for future deletion.
   */
  async uploadCourseThumbnail(file: Express.Multer.File): Promise<UploadApiResponse> {
    return this.upload(file, 'courses/thumbnails', 'image', {
      transformation: [{ width: 1280, height: 720, crop: 'fill' }],
    });
  }

  // ─── icons (categories, badges, etc) ─────────────────────────────

  async uploadIcon(file: Express.Multer.File): Promise<string> {
    const result = await this.upload(file, 'icons', 'image', {
      transformation: [{ width: 128, height: 128, crop: 'fill' }],
    });
    return result.secure_url;
  }

  // ─── course resources (PDFs, docs, slides) ───────────────────────

  /**
   * Returns full result so callers can store public_id for future deletion.
   */
  async uploadResource(file: Express.Multer.File): Promise<UploadApiResponse> {
    return this.upload(file, 'courses/resources', 'raw');
  }

  // ─── certificates ─────────────────────────────────────────────────

  async uploadCertificate(
    file: Express.Multer.File,
    userId: string,
    courseId: string,
  ): Promise<string> {
    const result = await this.upload(file, 'certificates', 'raw', {
      public_id: `wws/certificates/${userId}-${courseId}`,
      overwrite: true,
    });
    return result.secure_url;
  }

  // ─── short promo videos ───────────────────────────────────────────

  /**
   * Returns full result so callers can store public_id for future deletion.
   */
  async uploadPromoVideo(file: Express.Multer.File): Promise<UploadApiResponse> {
    return this.upload(file, 'courses/promos', 'video', {
      transformation: [{ quality: 'auto' }],
    });
  }

  // ─── delete any file by its public_id ────────────────────────────

  async deleteFile(
    publicId: string,
    resourceType: 'image' | 'video' | 'raw' = 'image',
  ): Promise<void> {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
  }

  // ─── extract public_id from a cloudinary URL ─────────────────────

  extractPublicId(url: string): string {
    const parts = url.split('/');
    const folder = parts
      .slice(parts.indexOf('upload') + 2)
      .join('/')
      .split('.')[0];
    return folder;
  }
}