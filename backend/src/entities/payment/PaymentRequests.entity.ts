import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Payment } from './Payment.entity';
import { Request } from '../request/Request.entity';
import { Advance } from '../advance-payment/Advance.entity';

@Entity('PaymentRequests')
export class PaymentRequests extends BaseEntity {
  @Column({ name: 'PaymentID', type: 'uuid' })
  PaymentID: string;

  @ManyToOne(() => Payment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'PaymentID', referencedColumnName: 'id' })
  Payment: Payment;

  @Column({ name: 'RequestID', type: 'uuid', nullable: true })
  RequestID: string;

  @ManyToOne(() => Request, { nullable: true })
  @JoinColumn({ name: 'RequestID', referencedColumnName: 'id' })
  Request: Request;

  @Column({ name: 'AdvanceID', type: 'uuid', nullable: true })
  AdvanceID: string;

  @ManyToOne(() => Advance, { nullable: true })
  @JoinColumn({ name: 'AdvanceID', referencedColumnName: 'id' })
  Advance: Advance;

  @Column({
    name: 'AmountFromReserved',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  AmountFromReserved: number;

  @Column({
    name: 'AmountFromAvailable',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  AmountFromAvailable: number;
}
