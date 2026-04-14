import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Field, ID, ObjectType } from '@nestjs/graphql';
import { User } from './user.entity';

@ObjectType()
@Entity('user_profiles')
export class UserProfile {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column()
  firstName: string;

  @Field()
  @Column()
  lastName: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  bio: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  country: string;

  // Cloudinary secure URL
  @Field({ nullable: true })
  @Column({ nullable: true })
  avatar: string;

  // Cloudinary public_id — needed to delete/replace old avatar
  // Not exposed via GraphQL — internal use only
  @Column({ nullable: true })
  avatarPublicId: string;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;

  // ---------- Relations ----------

  /**
   * @JoinColumn lives here on the "owning" side.
   * This means user_profiles table holds the userId foreign key column.
   */
  @OneToOne(() => User, (user) => user.profile, { onDelete: 'CASCADE' })
  @JoinColumn()
  user: User;

  // ---------- Computed ----------

  @Field()
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }
}