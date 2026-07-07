import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('ExpenseTransaction')
export class ExpenseTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  ExpenseID: string;

  @Column({ nullable: true })
  ExpenseSubCategoryID: string;

  @Column({ nullable: true })
  ExpenseCategoryID: string;

  @Column({ nullable: true })
  BudgetOwnerID: string;

  @Column({ nullable: true })
  ExecutingDepartmentID: string;

  @Column({ type: 'decimal', precision: 18, scale: 3 })
  Amount: number;

  @Index()
  @Column({ nullable: true })
  ReferenceID: string;

  @Column({ length: 50 })
  Status: string;

  @CreateDateColumn()
  TransactionDate: Date;
}
