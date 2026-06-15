import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ApprovalTree } from './ApprovalTree.entity';
import { BudgetPeriod } from './BudgetPeriod.entity';
import { Department } from './Department.entity';
import { Employee } from './Employee.entity';
import { Status } from './Status.entity';
import { TransactionType } from './TransactionType.entity';
import { Workflow } from './Workflow.entity';
import { RequestTemplate } from './RequestTemplate.entity';

/**
 * quản lý danh sách yêu cầu mua hàng
 */
@Entity('Request')
export class Request {
  @PrimaryGeneratedColumn('uuid')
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

  @Column({ type: 'decimal', nullable: true }) // Tổng số tiền đã thanh toán
  TotalAmountPaid: number;

  @Column({ type: 'decimal', nullable: true }) // Tổng số tiền chưa thanh toán
  TotalAmountRemaining: number;

  @Column({ type: 'uuid', nullable: true }) // ID trạng thái
  StatusID: string;

  @Column({ type: 'uuid', nullable: true }) // Id quy trinh
  WorkflowID: string;

  @Column({ type: 'uuid', nullable: true }) // ID mẫu
  TemplateID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Người mua hàng
  BuyerID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Transaction
  TransactionID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // STT theo TransactionType
  TransactionSEQ: string;

  @ManyToOne(() => TransactionType)
  @JoinColumn({ name: 'TransactionTypeID' })
  transactionType: TransactionType;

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

  @ManyToOne(() => RequestTemplate)
  @JoinColumn({ name: 'TemplateID' })
  template: RequestTemplate;
}
