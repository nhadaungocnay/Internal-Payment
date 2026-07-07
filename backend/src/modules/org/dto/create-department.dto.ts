import { IsString, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDepartmentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  DepartmentCode: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  DepartmentName: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  Active?: boolean;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  ParentDepartmentID?: string;
}
