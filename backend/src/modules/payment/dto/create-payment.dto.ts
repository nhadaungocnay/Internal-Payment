import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsArray,
  ValidateNested,
  IsEnum,
  IsDateString,
  IsNumber,
  Min,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentType } from '../../../entities/payment/Payment.entity';

const UUID_REGEX =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export class CreatePaymentDetailDto {
  @IsOptional()
  @Matches(UUID_REGEX, {
    message: 'ExpenseID must be a valid UUID format (8-4-4-4-12 hex format)',
  })
  ExpenseID?: string;

  @IsOptional()
  @IsString()
  Description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  EmployeeAmount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  Amount?: number;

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
  @IsOptional()
  @IsString()
  PaymentType?: string;

  @IsString()
  @IsNotEmpty()
  Title: string;

  @Matches(UUID_REGEX, {
    message:
      'TransactionTypeID must be a valid UUID format (8-4-4-4-12 hex format)',
  })
  TransactionTypeID: string;

  @IsOptional()
  @Matches(UUID_REGEX, {
    message:
      'ApprovalTreeID must be a valid UUID format (8-4-4-4-12 hex format)',
  })
  ApprovalTreeID?: string;

  @IsOptional()
  @Matches(UUID_REGEX, {
    message: 'RequesterID must be a valid UUID format (8-4-4-4-12 hex format)',
  })
  RequesterID?: string;

  @IsOptional()
  @Matches(UUID_REGEX, {
    message: 'AccountantID must be a valid UUID format (8-4-4-4-12 hex format)',
  })
  AccountantID?: string;

  @IsOptional()
  @Matches(UUID_REGEX, {
    message: 'CompanyID must be a valid UUID format (8-4-4-4-12 hex format)',
  })
  CompanyID?: string;

  @IsOptional()
  @Matches(UUID_REGEX, {
    message: 'RequestID must be a valid UUID format (8-4-4-4-12 hex format)',
  })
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
  @Matches(UUID_REGEX, {
    message:
      'BudgetPeriodID must be a valid UUID format (8-4-4-4-12 hex format)',
  })
  BudgetPeriodID?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePaymentDetailDto)
  Details?: CreatePaymentDetailDto[];

  @IsOptional()
  @IsDateString()
  ExpectedPaymentDate?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  AccountantTotalAmount?: number;

  // ttnb#505: CONTRACT_DIRECT grouping — installments sharing a
  // ContractID attach to one PaymentProfile; ContractTotalAmount is
  // the contract value declared on the first installment.
  @IsOptional()
  @Matches(UUID_REGEX, {
    message: 'ContractID must be a valid UUID format (8-4-4-4-12 hex format)',
  })
  ContractID?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  ContractTotalAmount?: number;

  @IsOptional()
  AdvanceClearingTransaction?: boolean;
}
