import { ApiProperty } from '@nestjs/swagger';
import { StudyDto } from '../study.dto';

export class GetStudiesResDto {
  @ApiProperty({ type: [StudyDto] })
  studies: StudyDto[];
}
