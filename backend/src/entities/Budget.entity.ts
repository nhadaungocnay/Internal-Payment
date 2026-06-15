import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';

/**
 * Quản lý danh sách ngân sách
 */
@Entity('Budget')
export class Budget {
  @PrimaryGeneratedColumn('uuid') // ID ngân sách
  PrimaryKey: string;

  @Column({ type: 'datetime' }) // Ngày tạo
  CreationTimestamp: Date;

  @Column({ type: 'varchar', length: 255 }) // Người tạo
  CreatedBy: string;

  @Column({ type: 'datetime', nullable: true }) // Ngày sửa
  ModificationTimestamp: Date;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Người sửa
  ModifiedBy: string;

  @Column({ type: 'int', nullable: true }) // Mã ngân sách
  BudgetCode: number;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Tên ngân sách
  BudgetName: string;
}
