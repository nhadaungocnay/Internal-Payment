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

  @Column({ type: 'uuid', nullable: true })
  ExpenseID: string;

  @Column({ type: 'uuid', nullable: true })
  ExpenseSubCategoryID: string;

  @Column({ type: 'uuid', nullable: true })
  ExpenseCategoryID: string;

  @Column({ type: 'uuid', nullable: true })
  BudgetOwnerID: string;

  @Column({ type: 'uuid', nullable: true })
  ExecutingDepartmentID: string;

  @Column({ type: 'decimal', precision: 18, scale: 3 })
  Amount: number;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  ReferenceID: string;

  @Column({ length: 50 })
  Status: string;

  @CreateDateColumn()
  TransactionDate: Date;
}
