import { ApiProperty } from '@nestjs/swagger';
import { ChatbotDto } from '../../../dtos/responses/chatbot-res.dto';

export class ParticipantProgressResDto {
  @ApiProperty()
  studyId: number;

  @ApiProperty({ type: [ChatbotDto] })
  chatbotOrder: ChatbotDto[];

  @ApiProperty({ type: [Number] })
  completedChatbotIds: number[];

  @ApiProperty({ type: ChatbotDto, nullable: true })
  currentChatbot: ChatbotDto | null;

  @ApiProperty()
  isComplete: boolean;
}
