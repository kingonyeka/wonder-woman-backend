import { Field, InputType } from '@nestjs/graphql';
import { IsBoolean, IsOptional } from 'class-validator';

@InputType()
export class UpdateNotificationSettingsInput {
  /**
   * All fields are optional — only what's passed gets updated.
   * This matches the UI: user toggles what they want, hits Save,
   * we only update the fields that changed.
   */

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  newCourses?: boolean;

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  liveSessionReminders?: boolean;

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  communityMentions?: boolean;

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  platformUpdates?: boolean;

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  mobileAppAlerts?: boolean;
}