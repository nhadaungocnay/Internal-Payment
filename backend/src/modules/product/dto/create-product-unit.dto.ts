import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsDateString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductUnitDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  ProductID: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  UnitID: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  BeginDate?: Date;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  EndDate?: Date;

  @ApiPropertyOptional({ default: 1 })
  @IsNumber()
  @IsOptional()
  ConversionRate?: number;
}
