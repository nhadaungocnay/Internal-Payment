import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { BudgetPeriod } from './BudgetPeriod.entity';
import { Status } from './Status.entity';
import { TransactionType } from './TransactionType.entity';
import { Workflow } from './Workflow.entity';

@Entity('BudgetTransfer')
export class BudgetTransfer {
  @PrimaryGeneratedColumn('uuid') // ID
  PrimaryKey: string;

  @Column({ type: 'datetime' }) // Ngày tạo
  CreationTimestamp: Date;

  @Column({ type: 'varchar', length: 255 }) // Người tạo
  CreatedBy: string;

  @Column({ type: 'datetime', nullable: true }) // Ngày sửa
  ModificationTimestamp: Date;

  @Column({ type: 'uuid', nullable: true }) // ID loại giao dịch
  TransactionTypeID: string;

  @Column({ type: 'int', nullable: true }) // Người sửa
  SEQ: number;

  @Column({ type: 'decimal', nullable: true }) // Số tiền vd: 500 / - 500
  SourceAmount: number;

  @Column({ type: 'uuid', nullable: true }) // ID ngân sách theo kỳ Nguồn
  SourceBudgetPeriodID: string;

  @Column({ type: 'decimal', nullable: true }) // Số tiền vd: 500 / - 500
  DestinationAmount: number;

  @Column({ type: 'uuid', nullable: true }) // ID ngân sách  theo kỳ nhận
  DestinationBudgetPeriodID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Transaction
  TransactionID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // STT Transaction
  TransactionSEQ: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Nội dung
  Description: string;

  @Column({ type: 'uuid', nullable: true }) // ID trạng thái
  StatusID: string;

  @Column({ type: 'uuid', nullable: true }) // Id quy trinh
  WorkflowID: string;

  @ManyToOne(() => TransactionType)
  @JoinColumn({ name: 'TransactionTypeID' })
  transactionType: TransactionType;

  @ManyToOne(() => BudgetPeriod)
  @JoinColumn({ name: 'SourceBudgetPeriodID' })
  sourceBudgetPeriod: BudgetPeriod;

  @ManyToOne(() => BudgetPeriod)
  @JoinColumn({ name: 'DestinationBudgetPeriodID' })
  destinationBudgetPeriod: BudgetPeriod;

  @ManyToOne(() => Status)
  @JoinColumn({ name: 'StatusID' })
  status: Status;

  @ManyToOne(() => Workflow)
  @JoinColumn({ name: 'WorkflowID' })
  workflow: Workflow;
}
