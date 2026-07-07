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

  @Column()
  BudgetID: string;

  @Column()
  ApprovalTreeID: string;

  @Column({ default: true })
  Active: boolean;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
