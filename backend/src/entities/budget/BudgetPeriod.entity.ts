import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Budget } from './Budget.entity';
import { Period } from './Period.entity';

@Index(['BudgetID', 'PeriodID'])
@Entity('BudgetPeriod')
export class BudgetPeriod extends BaseEntity {
  @Column({ type: 'int', nullable: true })
  BudgetPeriodCode: number;

  @Column({ length: 500, nullable: true })
  BudgetPeriodName: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  PeriodID: string;

  @ManyToOne(() => Period)
  @JoinColumn({ name: 'PeriodID', referencedColumnName: 'id' })
  Period: Period;

  @Column({ type: 'date', nullable: true })
  BeginDate: Date;

  @Column({ type: 'date', nullable: true })
  EndDate: Date;

  @Index()
  @Column({ type: 'uuid' })
  BudgetID: string;

  @Column({ type: 'uuid', nullable: true })
  CompanyID: string | null;

  @ManyToOne(() => Budget)
  @JoinColumn({ name: 'BudgetID', referencedColumnName: 'id' })
  Budget: Budget;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  AllocatedAmount: number;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  AdjustmentAmount: number;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  ReservedAmount: number;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  PayableAmount: number;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  AdvancedAmount: number;

  @Column({ type: 'decimal', precision: 18, scale: 3, default: 0 })
  CommittedAmount: number;

  // deprecated: use BudgetManagerEmployeeID — removal after v1.42, do not read in new code
  // [DEBT]: remove column after backfill verified
  @Column({ type: 'uuid', nullable: true })
  BudgetManagerID: string;

  @Column({ name: 'BudgetManagerEmployeeID', type: 'uuid', nullable: true })
  BudgetManagerEmployeeID: string;

  @Column({ length: 50, nullable: true })
  OverBudgetPolicy: string;

  @Column({ default: true })
  Active: boolean;
}
