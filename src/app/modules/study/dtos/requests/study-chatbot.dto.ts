import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

export class StudyChatbotDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  id: number;
}
