import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ExpenseSubCategory } from './ExpenseSubCategory.entity';

/**
 * Quản lý mã chi phí
 */
@Entity('Expense')
export class Expense {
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

  @Column({ type: 'int', nullable: true }) // STT
  SEQ: number;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Mã chi phí
  ExpenseCode: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Tên chi phí
  ExpenseName: string;

  @Column({ type: 'uuid', nullable: true }) // ID danh mục chi phí con
  SubCategoryID: string;

  @ManyToOne(() => ExpenseSubCategory)
  @JoinColumn({ name: 'SubCategoryID' })
  subCategory: ExpenseSubCategory;
}
