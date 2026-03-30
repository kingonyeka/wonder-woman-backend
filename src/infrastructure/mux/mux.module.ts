import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import muxConfig from './mux.config';
import { MuxService } from './mux.service';

@Module({
  imports: [ConfigModule.forFeature(muxConfig)],
  providers: [MuxService],
  exports: [MuxService],
})
export class MuxModule {}
