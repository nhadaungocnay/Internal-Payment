import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Transaction } from '../transaction/Transaction.entity';
import { WorkflowStatusTransition } from './WorkflowStatusTransition.entity';
import { WorkflowStatus } from './WorkflowStatus.entity';

@Entity('WorkflowHistory')
export class WorkflowHistory {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'TransactionID', type: 'uuid', nullable: true })
  TransactionID: string;

  @ManyToOne(() => Transaction)
  @JoinColumn({ name: 'TransactionID' })
  Transaction: Transaction;

  @Column({ name: 'TransitionID', type: 'uuid', nullable: true })
  TransitionID: string;

  @ManyToOne(() => WorkflowStatusTransition, {
    createForeignKeyConstraints: false,
  })
  @JoinColumn({ name: 'TransitionID' })
  Transition: WorkflowStatusTransition;

  @Column({ name: 'FromStatusID', type: 'uuid', nullable: true })
  FromStatusID: string;

  @ManyToOne(() => WorkflowStatus, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'FromStatusID' })
  FromStatus: WorkflowStatus;

  @Column({ name: 'ToStatusID', type: 'uuid', nullable: true })
  ToStatusID: string;

  @ManyToOne(() => WorkflowStatus, { createForeignKeyConstraints: false })
  @JoinColumn({ name: 'ToStatusID' })
  ToStatus: WorkflowStatus;

  @Column({
    name: 'TransitionName',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  TransitionName: string;

  @Column({
    name: 'FromStatusName',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  FromStatusName: string;

  @Column({
    name: 'ToStatusName',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  ToStatusName: string;

  @Column({ name: 'Comment', type: 'varchar', length: 2000, nullable: true })
  Comment: string;

  @Column({ name: 'CreatedBy', type: 'varchar', length: 255, nullable: true })
  CreatedBy: string;

  @Column({ name: 'CreatedByID', type: 'uuid', nullable: true })
  CreatedByID: string;

  @Column({
    name: 'CreatedByName',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  CreatedByName: string;

  @CreateDateColumn({ name: 'CreatedAt' })
  CreatedAt: Date;
}
