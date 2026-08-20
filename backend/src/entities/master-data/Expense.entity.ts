import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { ExpenseSubCategory } from './ExpenseSubCategory.entity';

@Entity('Expense')
export class Expense extends BaseEntity {
  @Column({ name: 'SubCategoryID', type: 'uuid', nullable: true })
  SubCategoryID: string;

  @ManyToOne(() => ExpenseSubCategory, { nullable: true })
  @JoinColumn({ name: 'SubCategoryID' })
  SubCategory: ExpenseSubCategory;

  @Column({ unique: true })
  ExpenseCode: string;

  @Column()
  ExpenseName: string;

  @Column({ default: true })
  Active: boolean;
}
