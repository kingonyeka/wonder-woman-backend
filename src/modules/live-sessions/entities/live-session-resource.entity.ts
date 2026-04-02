import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';
import { LiveSession } from './live-session.entity';

export enum ResourceType {
  LINK = 'link',
  FILE = 'file',
}

registerEnumType(ResourceType, { name: 'ResourceType' });

@ObjectType()
@Entity('live_session_resources')
export class LiveSessionResource {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column()
  title!: string;

  // URL for links, or Cloudinary secure_url for files
  @Field()
  @Column()
  url!: string;

  @Field(() => ResourceType)
  @Column({ type: 'varchar', default: ResourceType.LINK })
  type!: ResourceType;

  // For files only — Cloudinary public_id for deletion
  @Column({ nullable: true })
  publicId?: string;

  // For files only — file size in bytes
  @Field({ nullable: true })
  @Column({ nullable: true, type: 'int' })
  fileSize?: number;

  @ManyToOne(() => LiveSession, (s) => s.resources, { onDelete: 'CASCADE' })
  @JoinColumn()
  session!: LiveSession;

  @Column()
  sessionId!: string;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;
}