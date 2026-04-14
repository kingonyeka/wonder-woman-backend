import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  BeforeInsert,
  BeforeUpdate,
  OneToOne,
} from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Field, ID, ObjectType } from '@nestjs/graphql';
import { UserProfile } from './user-profile.entity';
import { NotificationSettings } from '../../notifications/entities/notification.settings.entity';


// ---------- Constants ----------

export const UserRole = {
  USER: 'user',
  CREATOR: 'creator',
  ADMIN: 'admin',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const AuthProvider = {
  LOCAL: 'local',
  GOOGLE: 'google',
} as const;

export type AuthProvider = (typeof AuthProvider)[keyof typeof AuthProvider];

// ---------- Entity ----------

@ObjectType()
@Entity('users')
export class User {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Field()
  @Column({ unique: true })
  email!: string;

  @Column({ nullable: true })
  password?: string;

  @Field()
  @Column({ type: 'varchar', default: UserRole.USER })
  role!: UserRole;

  @Field()
  @Column({ type: 'varchar', default: AuthProvider.LOCAL })
  provider!: AuthProvider;

  @Column({ nullable: true })
  googleId?: string;

  @Field()
  @Column({ default: false })
  isEmailVerified!: boolean;

  @Column({ nullable: true, type: 'varchar' })
  emailVerificationToken?: string | null;

  @Column({ nullable: true, type: 'timestamptz' })
  emailVerificationExpires?: Date | null;

  @Column({ nullable: true, type: 'varchar' })
  passwordResetToken?: string | null;

  @Column({ nullable: true, type: 'timestamptz' })
  passwordResetExpires?: Date | null;

  // Fix: explicit 'int' type so TypeORM/Postgres knows exactly what column to create.
  // 'number | undefined' was being inferred as 'Object' which Postgres can't handle.
  @Column({ type: 'int', default: 0 })
  tokenVersion!: number;

  @Field()
  @Column({ default: true })
  isActive!: boolean;

  // ---------- Timestamps ----------

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;

  @Field({ nullable: true })
  @DeleteDateColumn()
  deletedAt?: Date;

  // ---------- Relations ----------

  @Field(() => UserProfile, { nullable: true })
  @OneToOne(() => UserProfile, (profile) => profile.user, { eager: true })
  profile?: UserProfile;

  @Field(() => NotificationSettings, { nullable: true })
  @OneToOne(() => NotificationSettings, (settings) => settings.user, {
    eager: false,
  })
  notificationSettings?: NotificationSettings;

  // ---------- Hooks ----------

  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword() {
    if (this.password && !this.password.startsWith('$2b$')) {
      this.password = await bcrypt.hash(this.password, 12);
    }
  }

  async comparePassword(attempt: string): Promise<boolean> {
    if (!this.password) return false;
    return bcrypt.compare(attempt, this.password);
  }
}