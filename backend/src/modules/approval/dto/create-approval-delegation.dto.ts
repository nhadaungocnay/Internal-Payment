import {
  IsString,
  IsNotEmpty,
  IsBoolean,
  IsOptional,
  IsDateString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateApprovalDelegationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  FromEmployeeID: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  ToEmployeeID: string;

  @ApiProperty()
  @IsDateString()
  @IsNotEmpty()
  StartDate: Date;

  @ApiProperty()
  @IsDateString()
  @IsNotEmpty()
  EndDate: Date;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  Reason: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  Active?: boolean;
}
