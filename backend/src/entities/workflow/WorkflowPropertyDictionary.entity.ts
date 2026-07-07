import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('WorkflowPropertyDictionary')
export class WorkflowPropertyDictionary {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'PropertyKey', type: 'varchar', length: 255 })
  PropertyKey: string;

  @Column({ name: 'DataType', type: 'varchar', length: 50, nullable: true })
  DataType: string; // boolean / string / number

  @Column({
    name: 'Description',
    type: 'nvarchar',
    length: 500,
    nullable: true,
  })
  Description: string;

  @Column({
    name: 'DefaultValue',
    type: 'nvarchar',
    length: 500,
    nullable: true,
  })
  DefaultValue: string;
}
