import { ApiProperty } from '@nestjs/swagger';

export class ChatbotDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ format: 'uri' })
  url: string;
}
