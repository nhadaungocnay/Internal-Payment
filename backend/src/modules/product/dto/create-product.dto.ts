import { IsString, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  SubCategoryID: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  ProductCode: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  ProductName: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  DefaultExpenseID?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  DefaultUnitID?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  Active?: boolean;
}
