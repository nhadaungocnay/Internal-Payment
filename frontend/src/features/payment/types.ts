/**
 * Shared types for the Payment feature (TASK-PAY-UI).
 * Mirrors backend PaymentType enum + CreatePaymentDto contract.
 */

// [DEBT]: PaymentType enum is deprecated for decision logic; logic uses TransactionType.PaymentBehavior.
// Kept for display labels and backward compatibility.
export enum PaymentType {
  CONTRACT_FROM_REQUEST = 'CONTRACT_FROM_REQUEST',
  ONE_OFF_PURCHASE = 'ONE_OFF_PURCHASE',
  DIRECT_EXPENSE = 'DIRECT_EXPENSE',
  CONTRACT_DIRECT = 'CONTRACT_DIRECT',
}

export const PAYMENT_TYPE_OPTIONS: { label: string; value: PaymentType }[] = [
  {
    label: 'Thanh toán đợt (Hợp đồng từ YC)',
    value: PaymentType.CONTRACT_FROM_REQUEST,
  },
  { label: 'Thanh toán mua hàng 1 lần', value: PaymentType.ONE_OFF_PURCHASE },
  { label: 'Chi trực tiếp', value: PaymentType.DIRECT_EXPENSE },
  { label: 'Hợp đồng trực tiếp', value: PaymentType.CONTRACT_DIRECT },
];

export interface PaymentDetailRow {
  Description?: string;
  EmployeeAmount: number;
  AccountantAmount?: number;
}

export interface PaymentRequestLink {
  RequestID: string;
  AmountFromReserved: number;
  AmountFromAvailable?: number;
}

export interface PaymentAdvanceLink {
  AdvanceID: string;
  Amount: number;
}

export interface CreatePaymentPayload {
  PaymentType: PaymentType;
  Title: string;
  TransactionTypeID: string;
  ApprovalTreeID?: string;
  RequesterID?: string;
  AccountantID?: string;
  RequestID?: string;
  Requests?: PaymentRequestLink[];
  Advances?: PaymentAdvanceLink[];
  BudgetPeriodID?: string;
  Details?: PaymentDetailRow[];
}

/** A Request/Document list option rendered in selects. */
export interface DocumentOption {
  id: string;
  Title?: string;
  TransactionNode?: { TransactionSEQ?: string; StatusName?: string };
  RemainingClearingAmount?: number;
}

/** Budget period option (nested Period.Name / Budget.Name). */
export interface BudgetPeriodOption {
  id: string;
  Period?: { PeriodName?: string };
  Budget?: { BudgetName?: string };
}
