import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Employee } from './Employee.entity';
import { AprrovalPosition } from './AprrovalPosition.entity';

/**
 * Ghi nhận lịch sử phê duyệt của các giao dịch
 */
@Entity('ApprovalTransactionHistory')
export class ApprovalTransactionHistory {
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

  @Column({ type: 'uuid', nullable: true }) // ID cây phê duyệt
  ApprovalID: string;

  @Column({ type: 'uuid', nullable: true }) // ID người phê duyệt
  ApproverID: string;

  @Column({ type: 'uuid', nullable: true }) // ID chức vụ
  PositionID: string;

  @Column({ type: 'int', nullable: true }) // Mức độ ưu tiên
  Priority: number;

  @Column({ type: 'uuid', nullable: true }) // ID chuyển tiếp
  TransitionID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Nội dung phê duyệt
  Description: string;

  @ManyToOne(() => Employee)
  @JoinColumn({ name: 'ApproverID' })
  approver: Employee;

  @ManyToOne(() => AprrovalPosition)
  @JoinColumn({ name: 'PositionID' })
  position: AprrovalPosition;
}
