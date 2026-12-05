import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Max, Min } from 'class-validator';
import { CUQ_ANSWER_OPTIONS } from '../../cuq.constants';
import type { CuqAnswerValue } from '../../cuq.constants';

export class SubmitCuqAnswerDto {
  @ApiProperty({ minimum: 1, maximum: 16 })
  @IsInt()
  @Min(1)
  @Max(16)
  questionId: number;

  @ApiProperty({ enum: CUQ_ANSWER_OPTIONS.map(({ value }) => value) })
  @IsIn(CUQ_ANSWER_OPTIONS.map(({ value }) => value))
  answer: CuqAnswerValue;
}
