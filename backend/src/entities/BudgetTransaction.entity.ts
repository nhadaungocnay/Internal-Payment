import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { BudgetPeriod } from './BudgetPeriod.entity';
import { Request } from './Request.entity';

/**
 * Số chi tiết giao dịch +/- của ngân sách liên quan với các giao dịch tham chiếu khác
 */
@Entity('BudgetTransaction')
export class BudgetTransaction {
  @PrimaryGeneratedColumn('uuid') // ID
  PrimaryKey: string;

  @Column({ type: 'datetime' }) // Ngày tạo
  CreationTimestamp: Date;

  @Column({ type: 'varchar', length: 255 }) // Người tạo
  CreatedBy: string;

  @Column({ type: 'datetime', nullable: true }) // Ngày sửa
  ModificationTimestamp: Date;

  @Column({ type: 'int', nullable: true }) // Người sửa
  SEQ: number;

  @Column({ type: 'varchar', length: 255, nullable: true }) // +/-
  Calcutlation: string;

  @Column({ type: 'decimal', nullable: true }) // Số tiền vd: 500 / - 500
  Amount: number;

  @Column({ type: 'uuid', nullable: true }) // ID ngân sách theo kỳ
  BudgetPeriodID: string;

  @Column({ type: 'boolean', nullable: true }) // 1 Active/ 0 In Active
  Active: boolean;

  @Column({ type: 'uuid', nullable: true }) // ID giao dịch tham chiếu
  ReferenceID: string;

  @Column({ type: 'uuid', nullable: true }) // ID loại giao dịch tham chiếu
  ReferenceTypeID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Mô tả giao dịch tham chiếu
  ReferenceDescription: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Pending/Committed/Cancelled for fund reservation
  TransactionStatus: string;

  @ManyToOne(() => BudgetPeriod)
  @JoinColumn({ name: 'BudgetPeriodID' })
  budgetPeriod: BudgetPeriod;

  @ManyToOne(() => Request)
  @JoinColumn({ name: 'ReferenceID' })
  reference: Request;
}
