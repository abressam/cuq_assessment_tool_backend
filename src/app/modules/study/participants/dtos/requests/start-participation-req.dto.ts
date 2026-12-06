import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Equals, IsEnum, IsOptional } from 'class-validator';
import {
  ChatbotExperience,
  ParticipantAgeGroup,
} from '../../participant.constants';

export class StartParticipationDto {
  @ApiProperty({ enum: [true] })
  @Equals(true)
  consentAccepted: true;

  @ApiPropertyOptional({ enum: ParticipantAgeGroup })
  @IsOptional()
  @IsEnum(ParticipantAgeGroup)
  ageGroup?: ParticipantAgeGroup;

  @ApiPropertyOptional({ enum: ChatbotExperience })
  @IsOptional()
  @IsEnum(ChatbotExperience)
  chatbotExperience?: ChatbotExperience;
}
