import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Payment } from './Payment.entity';
import { Expense } from '../master-data/Expense.entity';

@Entity('PaymentDetail')
export class PaymentDetail extends BaseEntity {
  @Column({ name: 'PaymentID', type: 'uuid' })
  PaymentID: string;

  @ManyToOne(() => Payment, (p) => p.Details, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'PaymentID', referencedColumnName: 'id' })
  Payment: Payment;

  @Column({ name: 'ExpenseID', type: 'uuid', nullable: true })
  ExpenseID: string;

  @ManyToOne(() => Expense)
  @JoinColumn({ name: 'ExpenseID', referencedColumnName: 'id' })
  Expense: Expense;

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
