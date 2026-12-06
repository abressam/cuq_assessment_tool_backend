import { PartialType } from '@nestjs/swagger';
import { CreateStudyDto } from './create-study-req.dto';

export class PutStudyDto extends PartialType(CreateStudyDto) {}
