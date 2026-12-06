import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmptyObject } from 'class-validator';
import { StudyDto } from './study-res.dto';

export class GetStudyResDto {
  @ApiProperty({ type: StudyDto })
  @IsNotEmptyObject({ nullable: false })
  study: StudyDto;
}
