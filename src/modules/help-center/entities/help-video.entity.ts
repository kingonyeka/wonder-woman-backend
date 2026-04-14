import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { Field, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
@Entity('help_videos')
export class HelpVideo {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column()
  title!: string;

  @Field({ nullable: true })
  @Column({ nullable: true, type: 'text' })
  description?: string;

  @Field()
  @Column()
  muxPlaybackId!: string;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  durationSeconds!: number;

  @Field({ nullable: true })
  @Column({ nullable: true })
  category?: string;

  @Field(() => Int)
  @Column({ type: 'int', default: 0 })
  sortOrder!: number;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;

  @Field(() => String)
  get playbackUrl(): string {
    return `https://stream.mux.com/${this.muxPlaybackId}.m3u8`;
  }

  @Field(() => String)
  get thumbnailUrl(): string {
    return `https://image.mux.com/${this.muxPlaybackId}/thumbnail.jpg`;
  }
}
