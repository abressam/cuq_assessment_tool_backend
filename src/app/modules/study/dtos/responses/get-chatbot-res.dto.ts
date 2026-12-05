import { ApiProperty } from '@nestjs/swagger';
import { ChatbotDto } from './chatbot-res.dto';

export class GetChatbotResDto {
  @ApiProperty({ type: ChatbotDto })
  chatbot: ChatbotDto;
}
