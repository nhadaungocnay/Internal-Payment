import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ApprovalTree } from './ApprovalTree.entity';
import { BudgetPeriod } from './BudgetPeriod.entity';
import { Department } from './Department.entity';
import { Employee } from './Employee.entity';
import { Status } from './Status.entity';
import { Workflow } from './Workflow.entity';

@Entity('Payment')
export class Payment {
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

  @Column({ type: 'uuid', nullable: true }) // ID Loại giao dịch
  TransactionTypeID: string;

  @Column({ type: 'uuid', nullable: true }) // ID ngân sách theo kỳ
  BudgetPeriodID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Người đề nghị
  RequesterID: string;

  @Column({ type: 'uuid', nullable: true }) // ID cây phê duyệt
  ApprovalTreeId: string;

  @Column({ type: 'uuid', nullable: true }) // ID bộ phận
  DepartmentID: string;

  @Column({ type: 'decimal', nullable: true }) // Tổng số tiền đề nghị
  TotalAmount: number;

  @Column({ type: 'uuid', nullable: true }) // ID trạng thái
  StatusID: string;

  @Column({ type: 'uuid', nullable: true }) // Id quy trinh
  WorkflowID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Kế toán
  AccountantID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Transaction
  TransactionID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // STT theo TransactionType
  TransactionSEQ: string;

  @Column({ type: 'boolean', nullable: true }) // Hoàn ứng
  AdvanceClearingTransaction: boolean;

  @Column({ type: 'decimal', nullable: true }) // Tổng số tiền tạm ứng
  TotalAdvanceAmount: number;

  @Column({ type: 'decimal', nullable: true }) // Tổng số tiền hoàn ứng
  ClearingAmount: number;

  @Column({ type: 'decimal', nullable: true }) // Tổng số tiền hoàn ứng còn lại
  RemainingClearingAmount: number;

  @Column({ type: 'uuid', nullable: true }) // Link to WorkflowStatus
  CurrentStatusID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // JSON array or comma separated URLs for paperless (-1 for MAX)
  AttachmentUrls: string;

  @Column({ type: 'boolean', nullable: true }) // Flag indicating if this payment clears an advance
  IsAdvanceClearance: boolean;

  @ManyToOne(() => BudgetPeriod)
  @JoinColumn({ name: 'BudgetPeriodID' })
  budgetPeriod: BudgetPeriod;

  @ManyToOne(() => Employee)
  @JoinColumn({ name: 'RequesterID' })
  requester: Employee;

  @ManyToOne(() => ApprovalTree)
  @JoinColumn({ name: 'ApprovalTreeId' })
  approvalTree: ApprovalTree;

  @ManyToOne(() => Department)
  @JoinColumn({ name: 'DepartmentID' })
  department: Department;

  @ManyToOne(() => Status)
  @JoinColumn({ name: 'StatusID' })
  status: Status;

  @ManyToOne(() => Workflow)
  @JoinColumn({ name: 'WorkflowID' })
  workflow: Workflow;

  @ManyToOne(() => Employee)
  @JoinColumn({ name: 'AccountantID' })
  accountant: Employee;
}
