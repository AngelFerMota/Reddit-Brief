import { IsString, IsOptional, IsArray, IsInt, Min, Max, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateInterestDto {
  @ApiProperty({ example: 'technology' })
  @IsString()
  @Matches(/^[A-Za-z0-9_]{1,21}$/, { message: 'Invalid subreddit name' })
  subreddit!: string;

  @ApiProperty({ example: ['AI', 'machine learning'], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keywords?: string[];

  @ApiProperty({ example: 3, minimum: 1, maximum: 5, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  @Type(() => Number)
  priority?: number;
}
