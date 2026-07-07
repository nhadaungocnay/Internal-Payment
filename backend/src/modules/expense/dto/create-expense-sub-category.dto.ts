import { IsString, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateExpenseSubCategoryDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  CategoryID: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  SubCategoryCode: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  SubCategoryName: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  Active?: boolean;
}
