import { ApiProperty } from '@nestjs/swagger';

export class CreateStatusCategoryDto {
  @ApiProperty({ description: 'Mã phân loại trạng thái', example: 'TO_DO' })
  CategoryCode: string;

  @ApiProperty({
    description: 'Tên phân loại trạng thái',
    example: 'Cần thực hiện',
  })
  CategoryName: string;

  @ApiProperty({ description: 'Màu nền', example: '#f4f5f7' })
  BackgroundColor: string;

  @ApiProperty({ description: 'Màu viền', example: '#dfe1e6' })
  BorderColor: string;

  @ApiProperty({ description: 'Màu chữ', example: '#42526e' })
  TextColor: string;

  @ApiProperty({ description: 'Kích hoạt', example: true, required: false })
  Active?: boolean;
}

export class UpdateStatusCategoryDto {
  @ApiProperty({ description: 'Mã phân loại trạng thái', required: false })
  CategoryCode?: string;

  @ApiProperty({ description: 'Tên phân loại trạng thái', required: false })
  CategoryName?: string;

  @ApiProperty({ description: 'Màu nền', required: false })
  BackgroundColor?: string;

  @ApiProperty({ description: 'Màu viền', required: false })
  BorderColor?: string;

  @ApiProperty({ description: 'Màu chữ', required: false })
  TextColor?: string;

  @ApiProperty({ description: 'Kích hoạt', required: false })
  Active?: boolean;
}
