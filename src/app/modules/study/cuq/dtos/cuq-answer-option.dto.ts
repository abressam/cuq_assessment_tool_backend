import { ApiProperty } from '@nestjs/swagger';
import { CUQ_ANSWER_OPTIONS } from '../cuq.constants';

export class CuqAnswerOptionDto {
  @ApiProperty({ enum: CUQ_ANSWER_OPTIONS.map(({ value }) => value) })
  value: number;

  @ApiProperty({ enum: CUQ_ANSWER_OPTIONS.map(({ label }) => label) })
  label: string;
}
