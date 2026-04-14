import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import ivsConfig from './ivs.config';
import { IvsService } from './ivs.service';

@Module({
  imports: [ConfigModule.forFeature(ivsConfig)],
  providers: [IvsService],
  exports: [IvsService],
})
export class IvsModule {}
