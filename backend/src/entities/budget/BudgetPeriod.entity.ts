import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Budget } from './Budget.entity';
import { Period } from './Period.entity';

@Index(['BudgetID', 'PeriodID'])
@Entity('BudgetPeriod')
export class BudgetPeriod {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @Column({ type: 'uuid', nullable: true })
  BudgetManagerID: string;

  @Column({ length: 50, nullable: true })
  OverBudgetPolicy: string;

  @Column({ default: true })
  Active: boolean;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
