import { ApiProperty } from '@nestjs/swagger';
import { StudyDto } from './study-res.dto';

export class GetStudiesResDto {
  @ApiProperty({ type: [StudyDto] })
  studies: StudyDto[];
}
