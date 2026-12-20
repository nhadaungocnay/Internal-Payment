import { Column, Index } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Entity } from 'typeorm';

/**
 * ttnb#475: immutable capture of a workflow's statuses + transitions at
 * a designer save. Transactions snapshot WorkflowVersion at creation;
 * the engine executes against this payload instead of live rows.
 */
@Entity('WorkflowVersionSnapshot')
@Index(['WorkflowID', 'Version'], { unique: true })
export class WorkflowVersionSnapshot extends BaseEntity {
  @Column({ name: 'WorkflowID', type: 'uuid' })
  WorkflowID: string;

  @Column({ name: 'Version', type: 'int' })
  Version: number;

  @Column({ name: 'PayloadJSON', type: 'simple-json', nullable: true })
  PayloadJSON: any;
}
