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

  @Column({ type: 'uuid' })
  BudgetID: string;

  @Column({ type: 'uuid' })
  ApprovalTreeID: string;

  @Column({ default: true })
  Active: boolean;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
