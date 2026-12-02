import { ApiProperty } from '@nestjs/swagger';
import { ChatbotDto } from '../chatbot.dto';

export class GetChatbotsResDto {
  @ApiProperty({ type: [ChatbotDto] })
  chatbots: ChatbotDto[];
}
