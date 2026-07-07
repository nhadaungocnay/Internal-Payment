import {
  IsString,
  IsNotEmpty,
  IsBoolean,
  IsOptional,
  IsNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateApprovalPositionDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  PositionCode: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  PositionName: string;

  @ApiPropertyOptional({ default: 100 })
  @IsNumber()
  @IsOptional()
  DefaultPriority?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsNumber()
  @IsOptional()
  DefaultLimit?: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  Active?: boolean;
}
