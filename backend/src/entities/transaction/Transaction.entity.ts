import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { TransactionWatcher } from './TransactionWatcher.entity';
import { TransactionType } from './TransactionType.entity';
import { Status } from '../workflow/Status.entity';
import { WorkflowStatus } from '../workflow/WorkflowStatus.entity';
import { Employee } from '../master-data/Employee.entity';

@Entity('Transaction')
export class Transaction {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'SEQ', type: 'int', nullable: true })
  SEQ: number;

  @Index({ unique: true })
  @Column({
    name: 'TransactionSEQ',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  TransactionSEQ: string;

  @Column({ name: 'ReferenceID', type: 'uuid', nullable: true })
  ReferenceID: string;

  @Index()
  @Column({ name: 'TransactionTypeID', type: 'uuid', nullable: true })
  TransactionTypeID: string;

  @ManyToOne(() => TransactionType)
  @JoinColumn({ name: 'TransactionTypeID' })
  TransactionType: TransactionType;

  @Column({
    name: 'TransactionTypeCode',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  TransactionTypeCode: string;

  @Column({
    name: 'TransactionTypeName',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  TransactionTypeName: string;

  @Column({ name: 'Title', type: 'varchar', length: 500, nullable: true })
  Title: string;

  @Index()
  @Column({ name: 'StatusID', type: 'uuid', nullable: true })
  StatusID: string;

  @ManyToOne(() => Status, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'StatusID' })
  Status: Status;

  @Column({ name: 'StatusCode', type: 'varchar', length: 255, nullable: true })
  StatusCode: string;

  @Column({ name: 'StatusName', type: 'varchar', length: 500, nullable: true })
  StatusName: string;

  @Column({ name: 'WorkflowID', type: 'uuid', nullable: true })
  WorkflowID: string;

  @Column({
    name: 'WorkflowCode',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  WorkflowCode: string;

  @Column({
    name: 'WorkflowName',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  WorkflowName: string;

  @CreateDateColumn({ name: 'CreatedAt' })
  CreatedAt: Date;

  @UpdateDateColumn({ name: 'UpdatedAt', nullable: true })
  UpdatedAt: Date;

  @Index()
  @Column({ name: 'CreatedBy', type: 'varchar', length: 255, nullable: true })
  CreatedBy: string;

  @Index()
  @Column({ name: 'CurrentApproverID', type: 'uuid', nullable: true })
  CurrentApproverID: string;

  @Column({ name: 'AdditionalApprovers', type: 'simple-json', nullable: true })
  AdditionalApprovers: string[];

  @Column({
    name: 'CurrentAssigneeID',
    type: 'uuid',
    nullable: true,
  })
  CurrentAssigneeID: string;

  @ManyToOne(() => Employee, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'CurrentAssigneeID' })
  CurrentAssignee: Employee;

  @ManyToOne(() => Employee, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'CurrentApproverID' })
  CurrentApprover: Employee;

  // alias: joins via StatusID (FK → WorkflowStatus.id, not WorkflowStatus.StatusID)
  @ManyToOne(() => WorkflowStatus, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'StatusID' })
  WorkflowStatusNode: WorkflowStatus;

  @Column({ name: 'AssigneeChangedAt', nullable: true })
  AssigneeChangedAt: Date;

  @Column({ name: 'ApprovalTreeID', type: 'uuid', nullable: true })
  ApprovalTreeID: string;

  @ManyToOne('ApprovalTree', { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'ApprovalTreeID' })
  ApprovalTree: any;

  @Column({ name: 'CurrentPriority', type: 'int', default: 0 })
  CurrentPriority: number;

  @Column({ name: 'ApprovalTreeVersion', type: 'int', nullable: true })
  ApprovalTreeVersion: number;

  @Column({ name: 'WorkflowVersion', type: 'int', nullable: true })
  WorkflowVersion: number;

  // ttnb#410: which tree is currently driving approvals on this node.
  @Column({ name: 'ActiveApprovalTreeID', type: 'uuid', nullable: true })
  ActiveApprovalTreeID: string | null;

  @Column({ name: 'ActiveApprovalTreeType', type: 'varchar', length: 30, nullable: true })
  ActiveApprovalTreeType: string | null;

  // ttnb#422: voter/threshold snapshot taken when a VOTE tree parks.
  @Column({ name: 'VoterSnapshot', type: 'simple-json', nullable: true })
  VoterSnapshot: string[] | null;

  @Column({ name: 'VoteThresholdSnapshot', type: 'int', nullable: true })
  VoteThresholdSnapshot: number | null;

  @Column({ name: 'ApprovalType', type: 'varchar', length: 20, nullable: true })
  ApprovalType: string;

  @Column({
    name: 'ApprovalResult',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  ApprovalResult: string;

  @Column({ name: 'CostApprovalTreeID', type: 'uuid', nullable: true })
  CostApprovalTreeID: string;

  @OneToMany(() => TransactionWatcher, (watcher) => watcher.TransactionNode)
  Watchers: TransactionWatcher[];

  @Index()
  @Column({ name: 'CompanyID', type: 'uuid', nullable: true })
  CompanyID: string;
}
