import { InputType, Field, ObjectType } from '@nestjs/graphql';
import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  IsNotEmpty,
  Matches,
} from 'class-validator';
import { User } from 'src/modules/users/entities/user.entity';


// ─── Register ─────────────────────────────────────────────────────────────────

@InputType()
export class RegisterInput {
  @Field()
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  firstName: string;

  @Field()
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  lastName: string;

  @Field()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @Field()
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(32, { message: 'Password must not exceed 32 characters' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    {
      message:
        'Password must contain uppercase, lowercase, number and special character',
    },
  )
  password: string;
}

// ─── Login ────────────────────────────────────────────────────────────────────

@InputType()
export class LoginInput {
  @Field()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  password: string;
}

// ─── Forgot Password ──────────────────────────────────────────────────────────

@InputType()
export class ForgotPasswordInput {
  @Field()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;
}

// ─── Reset Password ───────────────────────────────────────────────────────────

@InputType()
export class ResetPasswordInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  token: string;

  @Field()
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(32, { message: 'Password must not exceed 32 characters' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    {
      message:
        'Password must contain uppercase, lowercase, number and special character',
    },
  )
  newPassword: string;
}

// ─── Create Admin ─────────────────────────────────────────────────────────────

@InputType()
export class CreateAdminInput {
  @Field()
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  firstName: string;

  @Field()
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  lastName: string;

  @Field()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @Field()
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(32, { message: 'Password must not exceed 32 characters' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    {
      message:
        'Password must contain uppercase, lowercase, number and special character',
    },
  )
  password: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  adminSecret: string; // must match ADMIN_CREATION_SECRET in .env
}

// ─── Responses ────────────────────────────────────────────────────────────────

@ObjectType()
export class AuthResponse {
  @Field()
  accessToken: string;

  @Field(() => User)
  user: User;
}

@ObjectType()
export class MessageResponse {
  @Field()
  success: boolean;

  @Field()
  message: string;
}