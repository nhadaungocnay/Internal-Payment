import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Payroll } from './Payroll.entity';
import { BudgetPeriod } from '../budget/BudgetPeriod.entity';

@Entity('PayrollDetail')
export class PayrollDetail extends BaseEntity {
  @Index()
  @Column({ name: 'PayrollID', type: 'uuid' })
  PayrollID: string;

  @ManyToOne(() => Payroll, (payroll) => payroll.Details, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'PayrollID', referencedColumnName: 'id' })
  Payroll: Payroll;

  @Column({ name: 'Description', type: 'varchar', length: 255 })
  Description: string;

  @Index()
  @Column({ name: 'BudgetPeriodID', type: 'uuid' })
  BudgetPeriodID: string;

  @ManyToOne(() => BudgetPeriod)
  @JoinColumn({ name: 'BudgetPeriodID', referencedColumnName: 'id' })
  BudgetPeriod: BudgetPeriod;

  @Column({
    name: 'Amount',
    type: 'numeric',
    precision: 18,
    scale: 3,
    default: 0,
  })
  Amount: number;

  @Column({ name: 'SortOrder', type: 'int', default: 0 })
  SortOrder: number;

  @Column({
    name: 'BudgetCheckStatus',
    type: 'varchar',
    length: 50,
    default: 'PENDING',
  })
  BudgetCheckStatus: string;

  @Column({ name: 'BudgetCheckMessage', type: 'text', nullable: true })
  BudgetCheckMessage: string;

  @Column({ name: 'BudgetCheckedAt', type: 'timestamptz', nullable: true })
  BudgetCheckedAt: Date;
}
