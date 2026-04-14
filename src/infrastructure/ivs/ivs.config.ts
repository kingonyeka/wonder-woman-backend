import { registerAs } from '@nestjs/config';

export default registerAs('ivs', () => ({
  region:             process.env.AWS_REGION ?? 'us-east-1',
  // IVS recording configuration ARN — created once in the AWS console and
  // pointed at your wonder-woman S3 bucket. Store the ARN in env.
  recordingConfigArn: process.env.IVS_RECORDING_CONFIG_ARN ?? '',
}));
