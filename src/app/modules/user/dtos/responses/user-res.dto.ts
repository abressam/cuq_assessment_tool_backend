import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsString, IsNotEmpty } from 'class-validator';

export class UserDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  gender: string;

  @ApiProperty({ type: String, format: 'date', example: '1990-01-31' })
  @IsString()
  @IsNotEmpty()
  birthDate: string;

  @ApiProperty()
  @IsBoolean()
  isAdmin: boolean;

  @ApiProperty()
  @IsString()
  @IsEmail()
  @IsNotEmpty()
  email: string;
}
