import { ApiProperty } from '@nestjs/swagger';
import { ChatbotDto } from '../../dtos/chatbot.dto';
import { CuqQuestionDto } from './cuq-question.dto';

export class CuqQuestionnaireResDto {
  @ApiProperty()
  studyId: number;

  @ApiProperty({ type: ChatbotDto })
  chatbot: ChatbotDto;

  @ApiProperty({ type: [CuqQuestionDto] })
  questions: CuqQuestionDto[];
}
