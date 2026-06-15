import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Budget } from './Budget.entity';
import { ApprovalTree } from './ApprovalTree.entity';

/**
 * Bảng liên kết giữa danh sách ngân sách và các cây phê duyệt được sử dụng ngân sách
 */
@Entity('BudgetApprovalTree')
export class BudgetApprovalTree {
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

  @Column({ type: 'uuid', nullable: true }) // ID bộ phận
  ApprovalTreeID: string;

  @Column({ type: 'uuid', nullable: true }) // ID ngân sách
  BudgetId: string;

  @Column({ type: 'datetime', nullable: true }) // Thời gian bắt đầu
  BeginDate: Date;

  @Column({ type: 'datetime', nullable: true }) // Thời gian kết thúc
  EndDate: Date;

  @ManyToOne(() => ApprovalTree)
  @JoinColumn({ name: 'ApprovalTreeID' })
  approvalTree: ApprovalTree;

  @ManyToOne(() => Budget)
  @JoinColumn({ name: 'BudgetId' })
  budget: Budget;
}
