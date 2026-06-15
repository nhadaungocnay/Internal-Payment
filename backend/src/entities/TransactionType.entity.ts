import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { TransactionTypeCategory } from './TransactionTypeCategory.entity';
import { Workflow } from './Workflow.entity';

/**
 * Bảng quản lý loại giao dịch
 */
@Entity('TransactionType')
export class TransactionType {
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

  @Column({ type: 'varchar', length: 255, nullable: true }) // Mã loại giao dịch
  TransactionTypeCode: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Tên loại giao dịch
  TransactionTypeName: string;

  @Column({ type: 'uuid', nullable: true }) // ID danh mục loại giao dịch
  CategoryID: string;

  @Column({ type: 'int', nullable: true }) // STT hiện tại của Transaction
  CurrentSEQ: number;

  @Column({ type: 'int', nullable: true }) // Số gia tăng của Transaction
  IncrementSEQ: number;

  @Column({ type: 'uuid', nullable: true }) // Id quy trình
  WorkflowID: string;

  @ManyToOne(() => TransactionTypeCategory)
  @JoinColumn({ name: 'CategoryID' })
  category: TransactionTypeCategory;

  @ManyToOne(() => Workflow)
  @JoinColumn({ name: 'WorkflowID' })
  workflow: Workflow;
}
