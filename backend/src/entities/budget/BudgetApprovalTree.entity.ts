import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('BudgetApprovalTree')
export class BudgetApprovalTree {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 36 })
  BudgetID: string;

  @Column({ length: 36 })
  ApprovalTreeID: string;

  @Column({ default: true })
  Active: boolean;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
