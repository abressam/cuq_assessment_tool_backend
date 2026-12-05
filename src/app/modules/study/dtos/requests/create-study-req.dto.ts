import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Validate,
  ValidateNested,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { StudyChatbotDto } from './study-chatbot-req.dto';

export enum StudyDesignType {
  SIMPLE = 'simple',
  COMPARATIVE = 'comparative',
}

export enum StudyLanguage {
  EN = 'EN',
  PT_BR = 'PT-BR',
}

export function isChatbotCountValidForDesign(
  designType: StudyDesignType,
  chatbotCount: number,
): boolean {
  if (designType === StudyDesignType.SIMPLE) {
    return chatbotCount === 1;
  }
  if (designType === StudyDesignType.COMPARATIVE) {
    return chatbotCount >= 2 && chatbotCount <= 3;
  }
  return false;
}

@ValidatorConstraint({ name: 'chatbotCountMatchesDesignType', async: false })
class ChatbotCountMatchesDesignType implements ValidatorConstraintInterface {
  validate(chatbots: unknown, args: ValidationArguments): boolean {
    if (!Array.isArray(chatbots)) {
      return true;
    }

    const { designType } = args.object as { designType?: StudyDesignType };
    if (
      !Object.values(StudyDesignType).includes(designType as StudyDesignType)
    ) {
      return true;
    }
    return isChatbotCountValidForDesign(
      designType as StudyDesignType,
      chatbots.length,
    );
  }

  defaultMessage(): string {
    return 'simple studies require one chatbot; comparative studies require two or three';
  }
}

export class CreateStudyDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  objective: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  consentTerm: string;

  @ApiProperty({ enum: StudyDesignType })
  @IsEnum(StudyDesignType)
  designType: StudyDesignType;

  @ApiProperty({ enum: StudyLanguage })
  @IsEnum(StudyLanguage)
  language: StudyLanguage;

  @ApiProperty({ type: [StudyChatbotDto], minItems: 1, maxItems: 3 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(3)
  @ArrayUnique((chatbot: StudyChatbotDto) => chatbot?.id)
  @Validate(ChatbotCountMatchesDesignType)
  @ValidateNested({ each: true })
  @Type(() => StudyChatbotDto)
  chatbots: StudyChatbotDto[];

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  randomizeItems?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  collectDemographics?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  includeSus?: boolean;
}
