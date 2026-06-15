import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ExpenseCategory } from './ExpenseCategory.entity';

/**
 * Quản lý danh mục chi phí con
 */
@Entity('ExpenseSubCategory')
export class ExpenseSubCategory {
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

  @Column({ type: 'uuid', nullable: true }) // Id danh mục chi phí
  CategoryID: string;

  @ManyToOne(() => ExpenseCategory)
  @JoinColumn({ name: 'CategoryID' })
  category: ExpenseCategory;
}
