import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { SubmitCuqAnswerDto } from './submit-cuq-answer-req.dto';

export class SubmitCuqDto {
  @ApiProperty({ type: [SubmitCuqAnswerDto], minItems: 16, maxItems: 16 })
  @IsArray()
  @ArrayMinSize(16)
  @ArrayMaxSize(16)
  @ArrayUnique((answer: SubmitCuqAnswerDto) => answer?.questionId)
  @ValidateNested({ each: true })
  @Type(() => SubmitCuqAnswerDto)
  answers: SubmitCuqAnswerDto[];
}
