import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Status } from './Status.entity';
import { Workflow } from './Workflow.entity';

/**
 * - Bảng thiết lập các trạng thái có trong quy trình.
- Thiết lập phê duyệt cho trạng thái nếu có.
 */
@Entity('WorkflowStatus')
export class WorkflowStatus {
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
  StatusID: string;

  @Column({ type: 'uuid', nullable: true }) // ID cây phê duyệt
  ApprovalTreeID: string;

  @ManyToOne(() => Workflow)
  @JoinColumn({ name: 'WorkflowID' })
  workflow: Workflow;

  @ManyToOne(() => Status)
  @JoinColumn({ name: 'StatusID' })
  status: Status;
}
