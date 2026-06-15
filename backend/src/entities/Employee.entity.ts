import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Department } from './Department.entity';

/**
 * Quản lý danh mục thông tin nhân viên như email, sdt, slack... để phục vụ cho công việc phê duyệt
 */
@Entity('Employee')
export class Employee {
  @PrimaryGeneratedColumn('uuid') // Id Nhân viên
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

  @Column({ type: 'varchar', length: 255, nullable: true }) // Mã nhân viên
  EmployeeCode: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Tên nhân viên
  EmployeeName: string;

  @Column({ type: 'uuid', nullable: true }) // ID bộ phận
  DepartmentID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Email
  Email: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Số điện thoại
  PhoneNumber: string;

  @Column({ type: 'boolean', nullable: true }) // Còn làm việc
  Active: boolean;

  @ManyToOne(() => Department)
  @JoinColumn({ name: 'DepartmentID' })
  department: Department;
}
