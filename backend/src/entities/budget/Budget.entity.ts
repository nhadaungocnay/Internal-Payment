import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { BudgetDepartment } from './BudgetDepartment.entity';

@Entity('Budget')
export class Budget {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: true })
  CompanyID: string | null;

  @Column({ length: 50, unique: true })
  BudgetCode: string;

  @Column({ length: 255 })
  BudgetName: string;

  @Column({ type: 'text', nullable: true })
  Description: string;

  @Column({ type: 'uuid', nullable: true })
  DefaultBudgetManagerID: string;

  @Column({ length: 50, default: 'HARD_BLOCK' })
  DefaultOverBudgetPolicy: string; // HARD_BLOCK | REQUIRE_MANAGER_APPROVAL | ALLOW_ALL

  @Column({ default: true })
  Active: boolean;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;

  @OneToMany(() => BudgetDepartment, (bd) => bd.Budget)
  BudgetDepartments: BudgetDepartment[];
}
