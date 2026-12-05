import { ApiProperty } from '@nestjs/swagger';
import { ChatbotDto } from './chatbot-res.dto';

export class GetChatbotsResDto {
  @ApiProperty({ type: [ChatbotDto] })
  chatbots: ChatbotDto[];
}
