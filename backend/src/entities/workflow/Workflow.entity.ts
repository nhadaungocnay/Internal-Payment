import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('Workflow')
export class Workflow {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'WorkflowCode', type: 'varchar', length: 255 })
  WorkflowCode: string;

  @Column({
    name: 'WorkflowName',
    type: 'nvarchar',
    length: 500,
    nullable: true,
  })
  WorkflowName: string;
}
