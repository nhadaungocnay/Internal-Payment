import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';

/**
 * Quản lý danh mục bộ phận phòng ban
 */
@Entity('Department')
export class Department {
  @PrimaryGeneratedColumn('uuid') // ID bộ phận
  PrimaryKey: string;

  @Column({ type: 'datetime' }) // Ngày tạo
  CreationTimestamp: Date;

  @Column({ type: 'varchar', length: 255 }) // Người tạo
  CreatedBy: string;

  @Column({ type: 'datetime', nullable: true }) // Ngày sửa
  ModificationTimestamp: Date;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Người sửa
  ModifiedBy: string;

  @Column({ type: 'int', nullable: true }) // Mã bộ phận
  DepartmentCode: number;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Tên bộ phận
  DepartmentName: string;
}
