import { IsString, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUnitDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  UnitCode: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  UnitName: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  Active?: boolean;
}
