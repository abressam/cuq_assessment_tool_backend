import { ApiProperty } from '@nestjs/swagger';
import { ChatbotDto } from './chatbot.dto';
import {
  StudyDesignType,
  StudyLanguage,
} from './requests/create-study.dto';

export class StudyDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  title: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  consentTerm: string;

  @ApiProperty({ enum: StudyDesignType })
  designType: StudyDesignType;

  @ApiProperty({ enum: StudyLanguage })
  language: StudyLanguage;

  @ApiProperty()
  randomizeItems: boolean;

  @ApiProperty()
  collectDemographics: boolean;

  @ApiProperty()
  includeSus: boolean;

  @ApiProperty({ type: [ChatbotDto] })
  chatbots: ChatbotDto[];
}
