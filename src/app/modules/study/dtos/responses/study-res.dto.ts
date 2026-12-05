import { ApiProperty } from '@nestjs/swagger';
import { ChatbotDto } from './chatbot-res.dto';
import {
  StudyDesignType,
  StudyLanguage,
} from '../requests/create-study-req.dto';

export class StudyDto {
  @ApiProperty()
  id: number;

  @ApiProperty({
    description: 'Relative public path; append it to the API base URL.',
  })
  sharePath: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  objective: string;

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
