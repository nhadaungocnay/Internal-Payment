/**
 * Shared types for the Payment feature (TASK-PAY-UI).
 * Mirrors backend PaymentType enum + CreatePaymentDto contract.
 */

export enum PaymentType {
  CONTRACT_INSTALLMENT = 'CONTRACT_INSTALLMENT',
  ONE_OFF_PURCHASE = 'ONE_OFF_PURCHASE',
  ADVANCE_CLEARING = 'ADVANCE_CLEARING',
  DIRECT_EXPENSE = 'DIRECT_EXPENSE',
}

export const PAYMENT_TYPE_OPTIONS: { label: string; value: PaymentType }[] = [
  {
    label: 'Thanh toán đợt (Hợp đồng)',
    value: PaymentType.CONTRACT_INSTALLMENT,
  },
  { label: 'Thanh toán mua hàng 1 lần', value: PaymentType.ONE_OFF_PURCHASE },
  { label: 'Hoàn ứng / Cấn trừ Tạm ứng', value: PaymentType.ADVANCE_CLEARING },
  { label: 'Chi trực tiếp (Direct Expense)', value: PaymentType.DIRECT_EXPENSE },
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
