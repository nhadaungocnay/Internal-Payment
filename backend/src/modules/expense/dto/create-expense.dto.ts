import { IsString, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateExpenseDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  SubCategoryID?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  ExpenseCode: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  ExpenseName: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  Active?: boolean;
}
