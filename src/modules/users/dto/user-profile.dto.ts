import { Field, InputType } from '@nestjs/graphql';
import {
  IsString,
  IsOptional,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

// ─── Inputs ───────────────────────────────────────────────────────────────────

@InputType()
export class UpdateProfileInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'First name cannot be empty' })
  @MaxLength(50)
  firstName?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Last name cannot be empty' })
  @MaxLength(50)
  lastName?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;
}

@InputType()
export class UploadAvatarInput {
  /**
   * Full base64 data URI from the frontend.
   * e.g. "data:image/jpeg;base64,/9j/4AAQ..."
   *
   * Frontend encoding:
   *   const reader = new FileReader()
   *   reader.readAsDataURL(file)
   *   reader.onload = () => setBase64(reader.result as string)
   */
  @Field()
  @IsString()
  @IsNotEmpty()
  base64Image: string;
}