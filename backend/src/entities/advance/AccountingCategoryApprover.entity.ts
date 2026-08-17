import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { ExpenseCategory } from '../master-data/ExpenseCategory.entity';
import { User } from '../core/User.entity';

@Entity('AccountingCategoryApprover')
export class AccountingCategoryApprover extends BaseEntity {
  @Column({ name: 'ExpenseCategoryID', type: 'uuid' })
  ExpenseCategoryID: string;

  @ManyToOne(() => ExpenseCategory)
  @JoinColumn({ name: 'ExpenseCategoryID', referencedColumnName: 'id' })
  ExpenseCategory: ExpenseCategory;

  @Column({ name: 'AccountantUserID', type: 'uuid' })
  AccountantUserID: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'AccountantUserID', referencedColumnName: 'id' })
  AccountantUser: User;
}
