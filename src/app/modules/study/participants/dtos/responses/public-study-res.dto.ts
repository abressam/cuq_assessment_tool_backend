import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  StudyDesignType,
  StudyLanguage,
} from '../../../dtos/requests/create-study-req.dto';
import { ChatbotDto } from '../../../dtos/responses/chatbot-res.dto';
import {
  ChatbotExperience,
  ParticipantAgeGroup,
} from '../../participant.constants';

export class ChatbotExperienceOptionDto {
  @ApiProperty({ enum: ChatbotExperience })
  value: ChatbotExperience;

  @ApiProperty()
  label: string;
}

export class ParticipantDemographicOptionsDto {
  @ApiProperty({ enum: ParticipantAgeGroup, isArray: true })
  ageGroups: ParticipantAgeGroup[];

  @ApiProperty({ type: [ChatbotExperienceOptionDto] })
  chatbotExperience: ChatbotExperienceOptionDto[];
}

export class PublicStudyResDto {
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
  collectDemographics: boolean;

  @ApiProperty({ type: [ChatbotDto] })
  chatbots: ChatbotDto[];

  @ApiPropertyOptional({ type: ParticipantDemographicOptionsDto })
  demographicOptions?: ParticipantDemographicOptionsDto;
}
