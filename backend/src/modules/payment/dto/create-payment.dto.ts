import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsArray,
  ValidateNested,
  IsEnum,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentType } from '../../../entities/advance-payment/Payment.entity';

export class CreatePaymentDetailDto {
  @IsOptional()
  @IsString()
  Description?: string;

  @IsNumber()
  @Min(0.01)
  EmployeeAmount: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  AccountantAmount?: number;
}

export class CreatePaymentRequestDto {
  @IsUUID()
  RequestID: string;

  @IsNumber()
  @Min(0)
  AmountFromReserved: number;
}

export class CreatePaymentDto {
  @IsEnum(PaymentType)
  PaymentType: PaymentType;

  @IsString()
  @IsNotEmpty()
  Title: string;

  @IsUUID()
  TransactionTypeID: string;

  @IsOptional()
  @IsUUID()
  ApprovalTreeID?: string;

  @IsOptional()
  @IsUUID()
  RequesterID?: string;

  @IsOptional()
  @IsUUID()
  AccountantID?: string;

  @IsOptional()
  @IsUUID()
  RequestID?: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  @Type(() => String)
  RequestIDs?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  @Type(() => String)
  AdvanceIDs?: string[];

  @IsOptional()
  @IsUUID()
  BudgetPeriodID?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePaymentDetailDto)
  Details?: CreatePaymentDetailDto[];
}