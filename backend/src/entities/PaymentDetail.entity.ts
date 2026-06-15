import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Payment } from './Payment.entity';
import { Expense } from './Expense.entity';

@Entity('PaymentDetail')
export class PaymentDetail {
  @PrimaryGeneratedColumn('uuid') // ID
  PrimaryKey: string;

  @Column({ type: 'datetime' }) // Ngày tạo
  CreationTimestamp: Date;

  @Column({ type: 'varchar', length: 255 }) // Người tạo
  CreatedBy: string;

  @Column({ type: 'datetime', nullable: true }) // Ngày sửa
  ModificationTimestamp: Date;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Người sửa
  ModifiedBy: string;

  @Column({ type: 'int', nullable: true }) // STT
  SEQ: number;

  @Column({ type: 'uuid', nullable: true }) // ID phiếu thanh toán
  PaymentID: string;

  @Column({ type: 'decimal', nullable: true }) // Số tiền người đề nghị thanh toán ghi
  EmployeeAmount: number;

  @Column({ type: 'decimal', nullable: true }) // Số tiền kế toán ghi
  AccountantAmount: number;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Mô tả
  Description: string;

  @Column({ type: 'uuid', nullable: true }) // ID chi phí
  ExpenseID: string;

  @Column({ type: 'decimal', nullable: true }) // Số tiền thanh toán
  Amount: number;

  @ManyToOne(() => Payment)
  @JoinColumn({ name: 'PaymentID' })
  payment: Payment;

  @ManyToOne(() => Expense)
  @JoinColumn({ name: 'ExpenseID' })
  expense: Expense;
}
