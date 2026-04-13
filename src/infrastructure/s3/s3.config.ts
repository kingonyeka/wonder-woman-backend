import { registerAs } from '@nestjs/config';

export default registerAs('s3', () => ({
  region: process.env.AWS_REGION ?? 'us-east-1',
  bucket: process.env.S3_BUCKET_NAME ?? 'wonder-woman'
}));
