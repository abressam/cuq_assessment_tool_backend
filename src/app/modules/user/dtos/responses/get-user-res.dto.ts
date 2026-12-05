import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmptyObject } from 'class-validator';
import { UserDto } from '@app/modules/user/dtos/responses/user-res.dto';

export class GetUserResDto {
  @ApiProperty()
  @IsNotEmptyObject({ nullable: false })
  user: UserDto;
}
