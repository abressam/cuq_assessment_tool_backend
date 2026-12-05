import { ApiProperty } from '@nestjs/swagger';
import { CuqAnswerOptionDto } from './cuq-answer-option-res.dto';

export class CuqQuestionDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  text: string;

  @ApiProperty({ type: [CuqAnswerOptionDto] })
  options: CuqAnswerOptionDto[];
}
