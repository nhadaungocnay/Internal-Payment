import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { ProductSubCategory } from './ProductSubCategory.entity';
import { Expense } from './Expense.entity';
import { Unit } from './Unit.entity';

@Entity('Product')
export class Product extends BaseEntity {
  @Column()
  SubCategoryID: string;

  @ManyToOne(() => ProductSubCategory)
  @JoinColumn({ name: 'SubCategoryID' })
  SubCategory: ProductSubCategory;

  @Column({ unique: true })
  ProductCode: string;

  @Column()
  ProductName: string;

  @Column({ nullable: true })
  DefaultExpenseID: string;

  @ManyToOne(() => Expense)
  @JoinColumn({ name: 'DefaultExpenseID' })
  DefaultExpense: Expense;

  @Column({ nullable: true })
  DefaultUnitID: string;

  @ManyToOne(() => Unit)
  @JoinColumn({ name: 'DefaultUnitID' })
  DefaultUnit: Unit;

  @Column({ default: true })
  Active: boolean;
}
