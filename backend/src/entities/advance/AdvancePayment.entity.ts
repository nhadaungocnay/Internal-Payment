import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Advance } from './Advance.entity';
import { Payment } from '../payment/Payment.entity';

@Entity('AdvancePayment')
export class AdvancePayment extends BaseEntity {
  @Column({ name: 'AdvanceID', type: 'uuid' })
  AdvanceID: string;

  @ManyToOne(() => Advance)
  @JoinColumn({ name: 'AdvanceID', referencedColumnName: 'id' })
  Advance: Advance;

  @Column({ name: 'PaymentID', type: 'uuid' })
  PaymentID: string;

  @ManyToOne(() => Payment)
  @JoinColumn({ name: 'PaymentID', referencedColumnName: 'id' })
  Payment: Payment;

  @Column({
    name: 'ClearingAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  ClearingAmount: number;

  @Column({
    name: 'CurrentRemainingAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  CurrentRemainingAmount: number;

  @Column({
    name: 'NewRemainingAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  NewRemainingAmount: number;
}
