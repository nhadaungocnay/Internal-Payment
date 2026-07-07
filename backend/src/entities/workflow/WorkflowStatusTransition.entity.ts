import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Workflow } from './Workflow.entity';
import { WorkflowStatus } from './WorkflowStatus.entity';

@Entity('WorkflowStatusTransition')
export class WorkflowStatusTransition {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'WorkflowID', type: 'uuid', nullable: true })
  WorkflowID: string;

  @ManyToOne(() => Workflow)
  @JoinColumn({ name: 'WorkflowID' })
  Workflow: Workflow;

  @Column({ name: 'FromStatusID', type: 'uuid', nullable: true })
  FromStatusID: string;

  @ManyToOne(() => WorkflowStatus)
  @JoinColumn({ name: 'FromStatusID' })
  FromStatus: WorkflowStatus;

  @Column({ name: 'ToStatusID', type: 'uuid', nullable: true })
  ToStatusID: string;

  @ManyToOne(() => WorkflowStatus)
  @JoinColumn({ name: 'ToStatusID' })
  ToStatus: WorkflowStatus;

  @Column({
    name: 'TransitionName',
    type: 'nvarchar',
    length: 500,
    nullable: true,
  })
  TransitionName: string;

  @Column({ name: 'ScreenCode', type: 'varchar', length: 255, nullable: true })
  ScreenCode: string;

  @Column({ name: 'PropertiesJSON', type: 'simple-json', nullable: true })
  PropertiesJSON: any;
}
