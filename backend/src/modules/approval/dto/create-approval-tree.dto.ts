import {
  IsString,
  IsNotEmpty,
  IsBoolean,
  IsOptional,
  IsInt,
  IsIn,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateApprovalTreeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  TreeName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  Nodes: string;

  @ApiPropertyOptional({ default: 'ORG' })
  @IsString()
  @IsOptional()
  @IsIn(['ANY', 'ALL', 'VOTE', 'ORG'])
  ApprovalType?: string;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  VoteThreshold?: number;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  IsTemplate?: boolean;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  Description?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  Active?: boolean;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  PaymentAccountantID?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  BuyerID?: string;

  @ApiPropertyOptional({ default: 'DEPARTMENT' })
  @IsString()
  @IsOptional()
  @IsIn(['DEPARTMENT', 'ACCOUNTING_COST'])
  ApprovalTreeType?: string;
}
