import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  Matches,
} from 'class-validator';

export class CreateStatusCategoryDto {
  @ApiProperty({ description: 'Mã phân loại trạng thái', example: 'TO_DO' })
  @IsString()
  @IsNotEmpty()
  CategoryCode: string;

  @ApiProperty({
    description: 'Tên phân loại trạng thái',
    example: 'Cần thực hiện',
  })
  @IsString()
  @IsNotEmpty()
  CategoryName: string;

  @ApiProperty({ description: 'Màu nền', example: '#f4f5f7' })
  @IsString()
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Color must be hex #RRGGBB' })
  BackgroundColor: string;

  @ApiProperty({ description: 'Màu viền', example: '#dfe1e6' })
  @IsString()
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Color must be hex #RRGGBB' })
  BorderColor: string;

  @ApiProperty({ description: 'Màu chữ', example: '#42526e' })
  @IsString()
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Color must be hex #RRGGBB' })
  TextColor: string;

  @ApiProperty({ description: 'Kích hoạt', example: true, required: false })
  @IsBoolean()
  @IsOptional()
  Active?: boolean;
}

export class UpdateStatusCategoryDto {
  @ApiProperty({ description: 'Mã phân loại trạng thái', required: false })
  @IsString()
  @IsOptional()
  CategoryCode?: string;

  @ApiProperty({ description: 'Tên phân loại trạng thái', required: false })
  @IsString()
  @IsOptional()
  CategoryName?: string;

  @ApiProperty({ description: 'Màu nền', required: false })
  @IsString()
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Color must be hex #RRGGBB' })
  BackgroundColor?: string;

  @ApiProperty({ description: 'Màu viền', required: false })
  @IsString()
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Color must be hex #RRGGBB' })
  BorderColor?: string;

  @ApiProperty({ description: 'Màu chữ', required: false })
  @IsString()
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Color must be hex #RRGGBB' })
  TextColor?: string;

  @ApiProperty({ description: 'Kích hoạt', required: false })
  @IsBoolean()
  @IsOptional()
  Active?: boolean;
}
