import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export const RESET_EMAIL_LANGUAGES = ['pt', 'en'] as const;
export type ResetEmailLanguage = (typeof RESET_EMAIL_LANGUAGES)[number];

export class PostForgotPasswordReqDto {
  @ApiProperty()
  @IsString()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({
    enum: RESET_EMAIL_LANGUAGES,
    description: 'Language of the reset email. Defaults to pt.',
  })
  @IsOptional()
  @IsIn(RESET_EMAIL_LANGUAGES)
  language?: ResetEmailLanguage;
}
