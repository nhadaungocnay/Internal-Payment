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

  @Column({ length: 36, nullable: true })
  ExpenseID: string;

  @Column({ length: 36, nullable: true })
  ExpenseSubCategoryID: string;

  @Column({ length: 36, nullable: true })
  ExpenseCategoryID: string;

  @Column({ length: 36, nullable: true })
  BudgetOwnerID: string;

  @Column({ length: 36, nullable: true })
  ExecutingDepartmentID: string;

  @Column({ type: 'decimal', precision: 18, scale: 3 })
  Amount: number;

  @Index()
  @Column({ length: 36, nullable: true })
  ReferenceID: string;

  @Column({ length: 50 })
  Status: string;

  @CreateDateColumn()
  TransactionDate: Date;
}
