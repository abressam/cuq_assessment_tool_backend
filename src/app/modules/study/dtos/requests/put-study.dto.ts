import { PartialType } from '@nestjs/swagger';
import { CreateStudyDto } from './create-study.dto';

export class PutStudyDto extends PartialType(CreateStudyDto) {}
