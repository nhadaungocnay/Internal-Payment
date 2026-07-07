import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Transaction } from '../transaction/Transaction.entity';
import { Department } from '../master-data/Department.entity';
import { BudgetPeriod } from '../budget/BudgetPeriod.entity';
import { ApprovalTree } from '../master-data/ApprovalTree.entity';
import { RequestDetail } from './RequestDetail.entity';

@Entity('Request')
export class Request extends BaseEntity {
  @Column({ name: 'TransactionNodeID', type: 'uuid', nullable: true })
  TransactionNodeID: string;

  @ManyToOne(() => Transaction)
  @JoinColumn({ name: 'TransactionNodeID', referencedColumnName: 'id' })
  TransactionNode: Transaction;

  @Column({ name: 'Title', type: 'varchar', length: 255 })
  Title: string;

  @Column({ name: 'RequesterID', type: 'uuid', nullable: true })
  RequesterID: string;

  @Column({ name: 'DepartmentID', type: 'uuid', nullable: true })
  DepartmentID: string;

  @ManyToOne(() => Department)
  @JoinColumn({ name: 'DepartmentID', referencedColumnName: 'id' })
  Department: Department;

  @Column({ name: 'BudgetPeriodID', type: 'uuid', nullable: true })
  BudgetPeriodID: string;

  @ManyToOne(() => BudgetPeriod)
  @JoinColumn({ name: 'BudgetPeriodID', referencedColumnName: 'id' })
  BudgetPeriod: BudgetPeriod;

  @Column({ name: 'ApprovalTreeID', type: 'uuid', nullable: true })
  ApprovalTreeID: string;

  @ManyToOne(() => ApprovalTree)
  @JoinColumn({ name: 'ApprovalTreeID', referencedColumnName: 'id' })
  ApprovalTree: ApprovalTree;

  @Column({ name: 'BuyerID', type: 'uuid', nullable: true })
  BuyerID: string;

  @Column({ name: 'TemplateID', type: 'uuid', nullable: true })
  TemplateID: string;

  @Column({
    name: 'TotalAmount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  TotalAmount: number;

  @Column({
    name: 'TotalAmountPaid',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  TotalAmountPaid: number;

  @Column({
    name: 'TotalAmountRemaining',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  TotalAmountRemaining: number;

  @OneToMany(() => RequestDetail, (detail) => detail.Request, { cascade: true })
  Details: RequestDetail[];
}
