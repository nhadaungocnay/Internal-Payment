import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Payment } from './Payment.entity';

@Entity('PaymentDetail')
export class PaymentDetail extends BaseEntity {
  @Column({ name: 'PaymentID', type: 'uuid' })
  PaymentID: string;

  @ManyToOne(() => Payment, (p) => p.Details, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'PaymentID', referencedColumnName: 'id' })
  Payment: Payment;

  @Column({ name: 'Description', type: 'varchar', length: 500, nullable: true })
  Description: string;

  @Column({
    name: 'EmployeeAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  EmployeeAmount: number;

  @Column({
    name: 'AccountantAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  AccountantAmount: number;
}
