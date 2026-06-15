import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';

@Entity('WorkflowHistory')
export class WorkflowHistory {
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

  @Column({ type: 'uuid', nullable: true }) // ID giao dịch
  TransactionID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // STT giao dịch
  TransactionSEQ: string;

  @Column({ type: 'int', nullable: true }) // STT
  SEQ: number;

  @Column({ type: 'uuid', nullable: true }) // Id quy trình
  WorkflowID: string;

  @Column({ type: 'uuid', nullable: true }) // ID trạng thái hiện tại
  CurrentWorkflowStatusID: string;

  @Column({ type: 'uuid', nullable: true }) // ID chuyển tiếp
  TransitionID: string;

  @Column({ type: 'uuid', nullable: true }) // ID trạng thái đến
  NextWorkflowStatusID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Loại giao dịch
  TransactionTypeID: string;
}
