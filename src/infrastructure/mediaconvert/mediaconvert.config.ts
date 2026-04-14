import { registerAs } from '@nestjs/config';

export default registerAs('mediaconvert', () => ({
  region:       process.env.AWS_REGION ?? 'us-east-1',
  // Account-specific MediaConvert endpoint — get it from:
  //   aws mediaconvert describe-endpoints --region us-east-1
  endpoint:     process.env.MEDIACONVERT_ENDPOINT ?? '',
  // IAM role ARN that MediaConvert assumes to read S3 and write output
  roleArn:      process.env.MEDIACONVERT_ROLE_ARN ?? '',
  // S3 bucket for raw lecture uploads and transcoded HLS output
  bucket:       process.env.S3_BUCKET_NAME ?? 'wonder-woman',
  // Folder inside the bucket for raw uploaded MP4 files
  inputPrefix:  process.env.MEDIACONVERT_INPUT_PREFIX ?? 'lectures/raw',
  // Folder inside the bucket for transcoded HLS output
  outputPrefix: process.env.MEDIACONVERT_OUTPUT_PREFIX ?? 'lectures/hls',
}));
