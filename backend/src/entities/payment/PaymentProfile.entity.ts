import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Payment } from './Payment.entity';

@Entity('PaymentProfile')
export class PaymentProfile extends BaseEntity {
  @Column({ name: 'ContractID', type: 'uuid', nullable: true })
  ContractID: string;

  @Column({
    name: 'TotalAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  TotalAmount: number;

  @Column({
    name: 'PaidAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  PaidAmount: number;

  @Column({
    name: 'RemainingAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  RemainingAmount: number;

  // ttnb#505: cumulative amount paid/requested beyond TotalAmount.
  // CONTRACT_DIRECT over-remaining installments warn + record here
  // instead of blocking (BRD 04.3.4); recomputed absolutely at commit.
  @Column({
    name: 'OverageAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  OverageAmount: number;

  @Column({ name: 'Status', type: 'varchar', length: 50, default: 'ACTIVE' })
  Status: string;

  @OneToMany(() => Payment, (payment) => payment.PaymentProfile)
  Payments: Payment[];
}
