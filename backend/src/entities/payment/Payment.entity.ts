import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Transaction } from '../transaction/Transaction.entity';
import { Request } from '../request/Request.entity';
import { PaymentDetail } from './PaymentDetail.entity';
import { PaymentProfile } from './PaymentProfile.entity';
import { BudgetPeriod } from '../budget/BudgetPeriod.entity';

// Payment.PaymentType is kept for display/legacy rows; runtime branching uses TransactionType.PaymentBehavior only (ttnb#486).
// Kept for audit column persistence and backward compatibility.
export enum PaymentType {
  CONTRACT_FROM_REQUEST = 'CONTRACT_FROM_REQUEST',
  ONE_OFF_PURCHASE = 'ONE_OFF_PURCHASE',
  DIRECT_EXPENSE = 'DIRECT_EXPENSE',
  CONTRACT_DIRECT = 'CONTRACT_DIRECT',
}

@Entity('Payment')
export class Payment extends BaseEntity {
  @Index()
  @Column({ name: 'TransactionNodeID', type: 'uuid', nullable: true })
  TransactionNodeID: string;

  @ManyToOne(() => Transaction)
  @JoinColumn({ name: 'TransactionNodeID', referencedColumnName: 'id' })
  TransactionNode: Transaction;

  @Column({ name: 'AccountantID', type: 'uuid', nullable: true })
  AccountantID: string;

  @ManyToOne('Employee', { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'AccountantID' })
  Accountant: any;

  @Index()
  @Column({ name: 'RequesterID', type: 'uuid', nullable: true })
  RequesterID: string;

  @ManyToOne('Employee', { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'RequesterID' })
  Requester: any;

  @Column({ name: 'RequestID', type: 'uuid', nullable: true })
  RequestID: string;

  @ManyToOne(() => Request)
  @JoinColumn({ name: 'RequestID', referencedColumnName: 'id' })
  Request: Request;

  @Index()
  @Column({ name: 'BudgetPeriodID', type: 'uuid', nullable: true })
  BudgetPeriodID: string;
  @Column({ name: 'CompanyID', type: 'uuid', nullable: true })
  CompanyID: string | null;


  @ManyToOne(() => BudgetPeriod, { nullable: true })
  @JoinColumn({ name: 'BudgetPeriodID', referencedColumnName: 'id' })
  BudgetPeriod: BudgetPeriod;

  @Column({ name: 'PaymentProfileID', type: 'uuid', nullable: true })
  PaymentProfileID: string;

  @ManyToOne(() => PaymentProfile, (profile) => profile.Payments, {
    nullable: true,
  })
  @JoinColumn({ name: 'PaymentProfileID', referencedColumnName: 'id' })
  PaymentProfile: PaymentProfile;

  @Column({
    name: 'PaymentType',
    type: 'varchar',
    length: 50,
    default: PaymentType.DIRECT_EXPENSE,
  })
  PaymentType: PaymentType;

  @Column({ name: 'Title', type: 'varchar', length: 255 })
  Title: string;

  @Column({
    name: 'AdvanceClearingTransaction',
    default: false,
  })
  AdvanceClearingTransaction: boolean;

  // Amount semantics (ttnb#506 — read before writing reports):
  // - TotalAmount: requester's entered total (sum of detail
  //   EmployeeAmount). Set at creation; never overwritten by the
  //   accountant. This is the "employee amount" — no separate
  //   TotalEmployeeAmount column exists on purpose.
  // - AccountantTotalAmount: accountant's confirmed total (sum of
  //   detail AccountantAmount), entered at creation/update and at
  //   the accounting step. 0 = not entered yet.
  // - EFFECTIVE amount = AccountantTotalAmount > 0 ?
  //   AccountantTotalAmount : TotalAmount (see
  //   resolveEffectivePaymentAmount). Holds, commits, profile
  //   tracking and reports MUST use the effective amount — summing
  //   raw TotalAmount misreports any payment the accountant adjusted.
  @Column({
    name: 'TotalAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  TotalAmount: number;

  @Column({
    name: 'AccountantTotalAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  AccountantTotalAmount: number;

  @Column({
    name: 'TotalReservedConsumed',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  TotalReservedConsumed: number;

  @Column({
    name: 'TotalAvailableConsumed',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  TotalAvailableConsumed: number;

  // ttnb#385: original paper documents receipt confirmation.
  @Column({ name: 'OriginalDocumentReceivedAt', type: 'datetime', nullable: true })
  OriginalDocumentReceivedAt: Date | null;

  @Column({ name: 'OriginalDocumentReceivedBy', type: 'uuid', nullable: true })
  OriginalDocumentReceivedBy: string | null;

  @Column({ name: 'ExpectedPaymentDate', type: 'date', nullable: true })
  ExpectedPaymentDate: Date | null;

  @OneToMany(() => PaymentDetail, (detail) => detail.Payment, { cascade: true })
  Details: PaymentDetail[];
}
