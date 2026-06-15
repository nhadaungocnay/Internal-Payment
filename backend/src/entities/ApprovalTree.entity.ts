import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Department } from './Department.entity';

/**
 * Quản lý danh sách cây phê duyệt của các bộ phận.
Khi phát sinh 1 cây phê duyệt mới tự động cập nhật vào trong bảng nhóm phê duyệt chi tiết 
 */
@Entity('ApprovalTree')
export class ApprovalTree {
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

  @Column({ type: 'int', nullable: true }) // Mã cây phê duyệt
  ApprovalTreeCode: number;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Tên cây phê duyệt
  ApprovalTreeName: string;

  @Column({ type: 'uuid', nullable: true }) // ID bộ phận
  DepartmentID: string;

  @Column({ type: 'uuid', nullable: true }) // Id phê duyệt
  DefaultApprovalID: string;

  @ManyToOne(() => Department)
  @JoinColumn({ name: 'DepartmentID' })
  department: Department;
}
