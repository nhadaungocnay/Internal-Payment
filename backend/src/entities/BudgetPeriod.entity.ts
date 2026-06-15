import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Budget } from './Budget.entity';
import { Period } from './Period.entity';

/**
 * Quản lý cấp ngân sách theo kỳ và ngân sách còn lại của kỳ
 */
@Entity('BudgetPeriod')
export class BudgetPeriod {
  @PrimaryGeneratedColumn('uuid') // ID Kỳ ngân sách
  PrimaryKey: string;

  @Column({ type: 'datetime' }) // Ngày tạo
  CreationTimestamp: Date;

  @Column({ type: 'varchar', length: 255 }) // Người tạo
  CreatedBy: string;

  @Column({ type: 'datetime', nullable: true }) // Ngày sửa
  ModificationTimestamp: Date;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Người sửa
  ModifiedBy: string;

  @Column({ type: 'int', nullable: true }) // Mã kỳ ngân sách
  BudgetPeriodCode: number;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Tên kỳ ngân sách ( Tên kỳ + Tên ngân sách)
  BudgetPeriodName: string;

  @Column({ type: 'uuid', nullable: true }) // ID ngân sách
  BudgetID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Kỳ
  PeriodID: string;

  @Column({ type: 'decimal', nullable: true }) // Số tiền ngân sách được cấp
  BudgetAmount: number;

  @Column({ type: 'decimal', nullable: true }) // Số tiền ngân sách còn lại
  BudgetAmountRemaining: number;

  @Column({ type: 'datetime', nullable: true }) // Ngày bắt đầu theo kỳ ( lấy từ bảng dữ liệu Period)
  BeginDate: Date;

  @Column({ type: 'datetime', nullable: true }) // Ngày kết thúc theo kỳ ( lấy từ bảng dữ liệu Period)
  EndDate: Date;

  @ManyToOne(() => Budget)
  @JoinColumn({ name: 'BudgetID' })
  budget: Budget;

  @ManyToOne(() => Period)
  @JoinColumn({ name: 'PeriodID' })
  period: Period;
}
