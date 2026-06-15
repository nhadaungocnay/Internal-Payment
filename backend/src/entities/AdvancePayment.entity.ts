import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Payment } from './Payment.entity';
import { Advance } from './Advance.entity';

@Entity('AdvancePayment')
export class AdvancePayment {
  @PrimaryGeneratedColumn('uuid') // ID ngân sách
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

  @Column({ type: 'uuid', nullable: true }) // ID tạm ứng
  AdvanceID: string;

  @Column({ type: 'decimal', nullable: true }) // Số tiền tạm ứng còn lại hiện tại
  CurrentRemainingAmount: number;

  @Column({ type: 'decimal', nullable: true }) // Số tiền tạm ứng còn lại sau khi đối trừ hoàn ứng
  NewRemainingAmount: number;

  @Column({ type: 'uuid', nullable: true }) // ID thanh toán
  PaymentID: string;

  @Column({ type: 'decimal', nullable: true }) // Số tiền hoàn ứng 
  ClearingAmount: number;

  @Column({ type: 'decimal', nullable: true }) // Số tiền hoàn ứng còn lại sau khi đối trừ tạm ứng
  RemainingClearingAmount: number;

  @ManyToOne(() => Advance)
  @JoinColumn({ name: 'AdvanceID' })
  advance: Advance;

  @ManyToOne(() => Payment)
  @JoinColumn({ name: 'PaymentID' })
  payment: Payment;
}
