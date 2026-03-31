// import {
//   Entity,
//   PrimaryGeneratedColumn,
//   Column,
//   CreateDateColumn,
//   UpdateDateColumn,
//   BeforeInsert,
//   BeforeUpdate,
//   DeleteDateColumn,
// } from 'typeorm';
// import * as bcrypt from 'bcrypt';
// import { Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';

// // ---------- Constants (Enum Replacement) ----------

// export const UserRole = {
//   USER: 'user',
//   CREATOR: 'creator',
//   ADMIN: 'admin',
// } as const;

// export type UserRole = (typeof UserRole)[keyof typeof UserRole];

// export const AuthProvider = {
//   LOCAL: 'local',
//   GOOGLE: 'google',
// } as const;

// export type AuthProvider = (typeof AuthProvider)[keyof typeof AuthProvider];

// // ---------- GraphQL Registration ----------

// registerEnumType(UserRole, { name: 'UserRole' });
// registerEnumType(AuthProvider, { name: 'AuthProvider' });

// // ---------- Entity ----------

// @ObjectType()
// @Entity('users')
// export class User {
//   @Field(() => ID)
//   @PrimaryGeneratedColumn('uuid')
//   id: string;

//   @Field()
//   @Column()
//   firstName: string;

//   @Field()
//   @Column()
//   lastName: string;

//   @Field()
//   @Column({ unique: true })
//   email: string;

//   // Never expose password via GraphQL
//   @Column({ nullable: true })
//   password: string;

//   @Field(() => String)
//   @Column({
//     type: 'varchar',
//     default: UserRole.USER,
//   })
//   role: UserRole;

//   @Field(() => String)
//   @Column({
//     type: 'varchar',
//     default: AuthProvider.LOCAL,
//   })
//   provider: AuthProvider;

//   // Google OAuth ID
//   @Column({ nullable: true })
//   googleId: string;

//   // Avatar (Google / Cloudinary)
//   @Field({ nullable: true })
//   @Column({ nullable: true })
//   avatar: string;

//   @Field()
//   @Column({ default: false })
//   isEmailVerified: boolean;

//  @Column({ nullable: true, type: 'varchar' })
// emailVerificationToken: string | null;

// @Column({ nullable: true, type: 'timestamptz' })
// emailVerificationExpires: Date | null;

// @Column({ nullable: true, type: 'varchar' })
// passwordResetToken: string | null;

// @Column({ nullable: true, type: 'timestamptz' })
// passwordResetExpires: Date | null;

//   @Field()
//   @Column({ default: true })
//   isActive: boolean;

//   @Field()
//   @CreateDateColumn()
//   createdAt: Date;

//   @Field()
//   @UpdateDateColumn()
//   updatedAt: Date;

//   @Field({ nullable: true })
//   @DeleteDateColumn()
//   deletedAt: Date;

//   // ---------- Hooks ----------

//   @BeforeInsert()
//   @BeforeUpdate()
//   async hashPassword() {
//     if (this.password && !this.password.startsWith('$2b$')) {
//       this.password = await bcrypt.hash(this.password, 12);
//     }
//   }

//   async comparePassword(attempt: string): Promise<boolean> {
//     if (!this.password) return false;
//     return bcrypt.compare(attempt, this.password);
//   }

//   get fullName(): string {
//     return `${this.firstName} ${this.lastName}`;
//   }
// }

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
import { Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';
import { UserProfile } from './user-profile.entity';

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

// ---------- GraphQL Registration ----------

registerEnumType(UserRole, { name: 'UserRole' });
registerEnumType(AuthProvider, { name: 'AuthProvider' });

// ---------- Entity ----------

@ObjectType()
@Entity('users')
export class User {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ unique: true })
  email: string;

  // Never exposed via GraphQL
  @Column({ nullable: true })
  password: string;

  @Field(() => String)
  @Column({ type: 'varchar', default: UserRole.USER })
  role: UserRole;

  @Field(() => String)
  @Column({ type: 'varchar', default: AuthProvider.LOCAL })
  provider: AuthProvider;

  // Google OAuth ID — not exposed via GraphQL
  @Column({ nullable: true })
  googleId: string;

  @Field()
  @Column({ default: false })
  isEmailVerified: boolean;

  @Column({ nullable: true, type: 'varchar' })
  emailVerificationToken: string | null;

  @Column({ nullable: true, type: 'timestamptz' })
  emailVerificationExpires: Date | null;

  @Column({ nullable: true, type: 'varchar' })
  passwordResetToken: string | null;

  @Column({ nullable: true, type: 'timestamptz' })
  passwordResetExpires: Date | null;

  @Field()
  @Column({ default: true })
  isActive: boolean;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;

  @Field({ nullable: true })
  @DeleteDateColumn()
  deletedAt: Date;

  // ---------- Relations ----------

  /**
   * Every user has exactly one profile.
   * We don't put @JoinColumn here — it lives on UserProfile.
   * Use { eager: true } so profile is always loaded with the user
   * without needing explicit joins everywhere.
   */
  @Field(() => UserProfile, { nullable: true })
  @OneToOne(() => UserProfile, (profile) => profile.user, { eager: true })
  profile: UserProfile;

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