import { ApiProperty } from '@nestjs/swagger';
import { ChatbotDto } from '../../../dtos/responses/chatbot-res.dto';
import type { CuqAnswerValue } from '../../cuq.constants';

export class CuqResultAnswerDto {
  @ApiProperty()
  questionId: number;

  @ApiProperty()
  question: string;

  @ApiProperty({ enum: [1, 2, 3, 4, 5] })
  answer: CuqAnswerValue;

  @ApiProperty()
  answerLabel: string;
}

export class CuqResultResDto {
  @ApiProperty()
  assessmentId: number;

  @ApiProperty()
  studyId: number;

  @ApiProperty()
  chatbotId: number;

  @ApiProperty({ description: 'CUQ score from 0 to 100' })
  score: number;

  @ApiProperty({ description: 'Adjusted CUQ points out of 64' })
  points: number;

  @ApiProperty()
  positiveScore: number;

  @ApiProperty()
  negativeScore: number;

  @ApiProperty({ type: [CuqResultAnswerDto] })
  answers: CuqResultAnswerDto[];

  @ApiProperty()
  submittedAt: Date;

  @ApiProperty()
  isComplete: boolean;

  @ApiProperty({ type: ChatbotDto, nullable: true })
  nextChatbot: ChatbotDto | null;
}
