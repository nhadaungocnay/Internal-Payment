import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Transaction } from '../transaction/Transaction.entity';
import { BudgetPeriod } from '../budget/BudgetPeriod.entity';

@Entity('Advance')
export class Advance extends BaseEntity {
  @Index()
  @Column({ name: 'TransactionNodeID', type: 'uuid', nullable: true })
  TransactionNodeID: string;

  @ManyToOne(() => Transaction)
  @JoinColumn({ name: 'TransactionNodeID', referencedColumnName: 'id' })
  TransactionNode: Transaction;

  @Column({ name: 'AccountantID', type: 'uuid', nullable: true })
  AccountantID: string;

  @ManyToOne('Employee', { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'AccountantID' })
  Accountant: any;

  @Column({ name: 'BudgetPeriodID', type: 'uuid', nullable: true })
  BudgetPeriodID: string;
  @Column({ name: 'CompanyID', type: 'uuid', nullable: true })
  CompanyID: string | null;


  @ManyToOne(() => BudgetPeriod)
  @JoinColumn({ name: 'BudgetPeriodID', referencedColumnName: 'id' })
  BudgetPeriod: BudgetPeriod;

  @Column({ name: 'Title', type: 'varchar', length: 255 })
  Title: string;

  @Column({
    name: 'Description',
    type: 'varchar',
    length: 1000,
    nullable: true,
  })
  Description: string;

  @Column({
    name: 'AdvanceAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  AdvanceAmount: number;

  @Column({
    name: 'ClearingAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  ClearingAmount: number;

  @Column({
    name: 'RemainingClearingAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  RemainingClearingAmount: number;

  @Column({ name: 'ExpectedClearingDate', type: 'date', nullable: true })
  ExpectedClearingDate: Date | null;

  @Column({ name: 'RequesterID', type: 'uuid', nullable: true })
  RequesterID: string;

  @ManyToOne('Employee', { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'RequesterID' })
  Requester: any;
}
