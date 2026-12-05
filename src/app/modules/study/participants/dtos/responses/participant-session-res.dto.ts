import { ApiProperty } from '@nestjs/swagger';
import { ChatbotDto } from '../../../dtos/responses/chatbot-res.dto';

export class ParticipantSessionResDto {
  @ApiProperty()
  participantToken: string;

  @ApiProperty()
  studyId: number;

  @ApiProperty()
  consentAcceptedAt: Date;

  @ApiProperty({ type: [ChatbotDto] })
  chatbotOrder: ChatbotDto[];
}
