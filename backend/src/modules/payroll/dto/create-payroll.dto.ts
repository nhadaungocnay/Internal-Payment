import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';

const UUID_REGEX =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export class CreatePayrollDetailDto {
  @IsNotEmpty()
  @IsString()
  Description: string;

  @IsNotEmpty()
  @Matches(UUID_REGEX, {
    message: 'BudgetPeriodID must be a valid UUID format',
  })
  BudgetPeriodID: string;

  @IsNumber()
  @Min(0.001, { message: 'Amount must be greater than 0' })
  Amount: number;

  @IsOptional()
  @IsNumber()
  SortOrder?: number;
}

export class CreatePayrollDto {
  @IsNotEmpty({ message: 'Tiêu đề kỳ lương không được để trống' })
  @IsString()
  Title: string;

  @IsOptional()
  @IsString()
  Description?: string;

  @IsOptional()
  @Matches(UUID_REGEX, {
    message: 'RequesterID must be a valid UUID format',
  })
  RequesterID?: string;

  @IsOptional()
  @Matches(UUID_REGEX, {
    message: 'ApprovalTreeID must be a valid UUID format',
  })
  ApprovalTreeID?: string;

  @IsOptional()
  @Matches(UUID_REGEX, {
    message: 'CompanyID must be a valid UUID format',
  })
  CompanyID?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePayrollDetailDto)
  Details: CreatePayrollDetailDto[];
}
