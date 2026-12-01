import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Workflow } from './Workflow.entity';
import { Status } from './Status.entity';

export type BudgetBucketStage =
  | 'AVAILABLE'
  | 'RESERVED'
  | 'PAYABLE'
  | 'ADVANCED'
  | 'COMMITTED';

export type SemanticStage =
  | BudgetBucketStage
  | 'DRAFT'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'PAID'
  | 'REJECTED'
  | 'CANCELLED';

@Entity('WorkflowStatus')
export class WorkflowStatus {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'WorkflowID', type: 'uuid', nullable: true })
  WorkflowID: string;

  @ManyToOne(() => Workflow)
  @JoinColumn({ name: 'WorkflowID' })
  Workflow: Workflow;

  @Column({ name: 'StatusID', type: 'uuid', nullable: true })
  StatusID: string;

  @ManyToOne(() => Status)
  @JoinColumn({ name: 'StatusID' })
  Status: Status;

  @Column({ name: 'StatusCode', type: 'varchar', length: 255, nullable: true })
  StatusCode: string;

  @Column({ name: 'StatusName', type: 'varchar', length: 500, nullable: true })
  StatusName: string;

  @Column({ name: 'IsInitial', type: 'boolean', nullable: true })
  IsInitial: boolean;

  @Column({ name: 'IsFinal', type: 'boolean', nullable: true })
  IsFinal: boolean;

  @Column({ name: 'PropertiesJSON', type: 'simple-json', nullable: true })
  PropertiesJSON: any;

  @Column({
    name: 'SemanticStage',
    type: 'varchar',
    length: 32,
    nullable: true,
    default: 'IN_REVIEW',
  })
  SemanticStage: SemanticStage;
}
