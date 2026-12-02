import { ApiProperty } from '@nestjs/swagger';
import { ChatbotDto } from '../chatbot.dto';

export class GetChatbotResDto {
  @ApiProperty({ type: ChatbotDto })
  chatbot: ChatbotDto;
}
