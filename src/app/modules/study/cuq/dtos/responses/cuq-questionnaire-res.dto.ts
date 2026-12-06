import { ApiProperty } from '@nestjs/swagger';
import { ChatbotDto } from '../../../dtos/responses/chatbot-res.dto';
import { CuqQuestionDto } from './cuq-question-res.dto';

export class CuqQuestionnaireResDto {
  @ApiProperty()
  studyId: number;

  @ApiProperty({ type: ChatbotDto })
  chatbot: ChatbotDto;

  @ApiProperty({ type: [CuqQuestionDto] })
  questions: CuqQuestionDto[];
}
