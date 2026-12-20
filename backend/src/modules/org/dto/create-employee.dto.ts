import {
  IsString,
  IsNotEmpty,
  IsBoolean,
  IsOptional,
  IsEmail,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateEmployeeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  EmployeeCode: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  EmployeeName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  DepartmentID: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  Email?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  PhoneNumber?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  Active?: boolean;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  CompanyID?: string;
}
