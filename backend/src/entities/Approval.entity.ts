import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';

/**
 * Quản lý danh sách luồng phê duyệt
 */
@Entity('Approval')
export class Approval {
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

  @Column({ type: 'int', nullable: true }) // Mã phê duyệt
  ApprovalCode: number;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Tên phê duyệt
  ApprovalName: string;
}
