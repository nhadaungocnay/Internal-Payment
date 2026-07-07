import {
  IsUUID,
  IsBoolean,
  IsOptional,
  IsDateString,
  IsString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBudgetDepartmentDto {
  @ApiProperty({ description: 'The Budget ID' })
  @IsString()
  BudgetID: string;

  @ApiProperty({ description: 'The Department ID allowed to use this budget' })
  @IsString()
  DepartmentID: string;

  @ApiProperty({ description: 'Is active (default: true)', required: false })
  @IsOptional()
  @IsBoolean()
  Active?: boolean;

  @ApiProperty({ description: 'Start Date (YYYY-MM-DD)', required: false })
  @IsOptional()
  @IsDateString()
  StartDate?: string;

  @ApiProperty({ description: 'End Date (YYYY-MM-DD)', required: false })
  @IsOptional()
  @IsDateString()
  EndDate?: string;
}

export class UpdateBudgetDepartmentDto {
  @ApiProperty({ description: 'Is active', required: false })
  @IsOptional()
  @IsBoolean()
  Active?: boolean;

  @ApiProperty({ description: 'Start Date (YYYY-MM-DD)', required: false })
  @IsOptional()
  @IsDateString()
  StartDate?: string;

  @ApiProperty({ description: 'End Date (YYYY-MM-DD)', required: false })
  @IsOptional()
  @IsDateString()
  EndDate?: string;
}
