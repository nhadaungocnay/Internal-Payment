import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { WorkflowStatus } from './WorkflowStatus.entity';
import { Workflow } from './Workflow.entity';

/**
 * Bảng thiết lập liên kết các Status  trong Workflow thông qua các Transition
 */
@Entity('WorkflowStatusTransition')
export class WorkflowStatusTransition {
  @PrimaryGeneratedColumn('uuid') // ID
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

  @Column({ type: 'uuid', nullable: true }) // Id quy trình
  WorkflowID: string;

  @Column({ type: 'uuid', nullable: true }) // ID trạng thái hiện tại
  CurrentWorkflowStatusID: string;

  @Column({ type: 'uuid', nullable: true }) // ID trạng thái đến
  NextWorkflowStatusID: string;

  @ManyToOne(() => Workflow)
  @JoinColumn({ name: 'WorkflowID' })
  workflow: Workflow;

  @ManyToOne(() => WorkflowStatus)
  @JoinColumn({ name: 'CurrentWorkflowStatusID' })
  currentWorkflowStatus: WorkflowStatus;

  @ManyToOne(() => WorkflowStatus)
  @JoinColumn({ name: 'NextWorkflowStatusID' })
  nextWorkflowStatus: WorkflowStatus;
}
