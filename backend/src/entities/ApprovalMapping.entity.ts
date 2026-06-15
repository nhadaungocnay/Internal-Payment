import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ApprovalTree } from './ApprovalTree.entity';
import { Approval } from './Approval.entity';

/**
 * Bảng mapping cây phê duyệt với Luồng phê duyệt:
- 1 Cây phê duyệt có thể có nhiều luồng phê duyệt khác nhau cho từng quy trình giao dịch riêng
 */
@Entity('ApprovalMapping')
export class ApprovalMapping {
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

  @Column({ type: 'uuid', nullable: true }) // Id phê duyệt
  ApprovalID: string;

  @Column({ type: 'uuid', nullable: true }) // ID cây phê duyệt
  ApprovalTreeID: string;

  @Column({ type: 'boolean', nullable: true }) // 1: Kích hoạt , 0: Không kích hoạt
  Active: boolean;

  @ManyToOne(() => Approval)
  @JoinColumn({ name: 'ApprovalID' })
  approval: Approval;

  @ManyToOne(() => ApprovalTree)
  @JoinColumn({ name: 'ApprovalTreeID' })
  approvalTree: ApprovalTree;
}
