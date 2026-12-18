import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('Workflow')
export class Workflow {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'WorkflowCode', type: 'varchar', length: 255 })
  WorkflowCode: string;

  @Column({
    name: 'WorkflowName',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  WorkflowName: string;

  // ttnb#388: each published diagram save bumps this version. Transactions
  // snapshot it at creation so in-flight docs keep their original flow.
  @Column({ name: 'Version', type: 'int', default: 1 })
  Version: number;
}
