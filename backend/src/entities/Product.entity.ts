import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Expense } from './Expense.entity';
import { ProductSubCategory } from './ProductSubCategory.entity';
import { Unit } from './Unit.entity';

/**
 * quản lý sản phẩm
 */
@Entity('Product')
export class Product {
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

  @Column({ type: 'varchar', length: 255, nullable: true }) // Mã sản phẩm
  ProductCode: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Tên sản phẩm
  ProductName: string;

  @Column({ type: 'uuid', nullable: true }) // ID chi phí mặc định
  DefaultExpenseID: string;

  @Column({ type: 'uuid', nullable: true }) // ID Danh mục sản phẩm con
  SubCategoryID: string;

  @Column({ type: 'uuid', nullable: true }) // ID đơn vị tính mặc định
  DefaultUnitID: string;

  @ManyToOne(() => Expense)
  @JoinColumn({ name: 'DefaultExpenseID' })
  defaultExpense: Expense;

  @ManyToOne(() => ProductSubCategory)
  @JoinColumn({ name: 'SubCategoryID' })
  subCategory: ProductSubCategory;

  @ManyToOne(() => Unit)
  @JoinColumn({ name: 'DefaultUnitID' })
  defaultUnit: Unit;
}
