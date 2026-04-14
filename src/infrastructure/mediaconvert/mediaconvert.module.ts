import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import mediaConvertConfig from './mediaconvert.config';
import { MediaConvertService } from './mediaconvert.service';

@Module({
  imports: [ConfigModule.forFeature(mediaConvertConfig)],
  providers: [MediaConvertService],
  exports: [MediaConvertService],
})
export class MediaConvertModule {}
