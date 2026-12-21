/**
 * Shared types for the Payment feature (TASK-PAY-UI).
 * Mirrors backend PaymentBehavior values + CreatePaymentDto contract.
 * (ttnb#486: renamed from PaymentType; values are PaymentBehavior.)
 */
export enum PaymentBehavior {
  CONTRACT_FROM_REQUEST = 'CONTRACT_FROM_REQUEST',
  ONE_OFF_PURCHASE = 'ONE_OFF_PURCHASE',
  DIRECT_EXPENSE = 'DIRECT_EXPENSE',
  CONTRACT_DIRECT = 'CONTRACT_DIRECT',
}

export const PAYMENT_BEHAVIOR_OPTIONS: { label: string; value: PaymentBehavior }[] = [
  {
    label: 'Thanh toán đợt (Hợp đồng từ YC)',
    value: PaymentBehavior.CONTRACT_FROM_REQUEST,
  },
  { label: 'Thanh toán mua hàng 1 lần', value: PaymentBehavior.ONE_OFF_PURCHASE },
  { label: 'Chi trực tiếp', value: PaymentBehavior.DIRECT_EXPENSE },
  { label: 'Hợp đồng trực tiếp', value: PaymentBehavior.CONTRACT_DIRECT },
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
  PaymentType: PaymentBehavior;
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
