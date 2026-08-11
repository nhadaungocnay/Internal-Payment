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

  // Optional: End User picks Requests first; the Reserved/Available split is
  // recorded by the Accountant during posting (requirement §3). Backend treats
  // a missing split as 0 (deferred), not as an error.
  @IsOptional()
  @IsNumber()
  @Min(0)
  AmountFromReserved?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  AmountFromAvailable?: number;
}

export class CreatePaymentAdvanceDto {
  @IsUUID()
  AdvanceID: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  Amount?: number;
}

export class CreatePaymentDto {
  @IsEnum(PaymentType)
  PaymentType: PaymentType;

  @IsString()
  @IsNotEmpty()
  Title: string;

  @IsString()
  @IsNotEmpty()
  TransactionTypeID: string;

  @IsOptional()
  @IsString()
  ApprovalTreeID?: string;

  @IsOptional()
  @IsString()
  RequesterID?: string;

  @IsOptional()
  @IsString()
  AccountantID?: string;

  @IsOptional()
  @IsString()
  RequestID?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePaymentRequestDto)
  Requests?: CreatePaymentRequestDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePaymentAdvanceDto)
  Advances?: CreatePaymentAdvanceDto[];

  @IsOptional()
  @IsString()
  BudgetPeriodID?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePaymentDetailDto)
  Details?: CreatePaymentDetailDto[];
}
