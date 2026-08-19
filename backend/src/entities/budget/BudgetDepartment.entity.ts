import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Budget } from './Budget.entity';
import { Department } from '../master-data/Department.entity';

@Entity('BudgetDepartment')
export class BudgetDepartment extends BaseEntity {
  @Column({ type: 'uuid', name: 'BudgetID' })
  BudgetID: string;

  @Column({ type: 'uuid', name: 'DepartmentID' })
  DepartmentID: string;

  @Column({ type: 'boolean', default: true, name: 'Active' })
  Active: boolean;

  @Column({ type: 'date', name: 'StartDate' })
  StartDate: string; // YYYY-MM-DD

  @Column({ type: 'date', name: 'EndDate', default: '2099-12-31' })
  EndDate: string; // YYYY-MM-DD

  @ManyToOne(() => Budget)
  @JoinColumn({ name: 'BudgetID' })
  Budget: Budget;

  @ManyToOne(() => Department)
  @JoinColumn({ name: 'DepartmentID' })
  Department: Department;
}
