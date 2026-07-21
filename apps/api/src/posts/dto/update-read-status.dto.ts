import { IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateReadStatusDto {
  @ApiProperty()
  @IsBoolean()
  read!: boolean;
}
