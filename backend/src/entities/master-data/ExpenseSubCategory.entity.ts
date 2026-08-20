import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { ExpenseCategory } from './ExpenseCategory.entity';

@Entity('ExpenseSubCategory')
export class ExpenseSubCategory extends BaseEntity {
  @Column({ name: 'CategoryID', type: 'uuid' })
  CategoryID: string;

  @ManyToOne(() => ExpenseCategory)
  @JoinColumn({ name: 'CategoryID' })
  Category: ExpenseCategory;

  @Column({ unique: true })
  SubCategoryCode: string;

  @Column()
  SubCategoryName: string;

  @Column({ default: true })
  Active: boolean;
}
