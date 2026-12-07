import { ApiProperty } from '@nestjs/swagger';

export class MessageResDto {
  @ApiProperty()
  message: string;
}
