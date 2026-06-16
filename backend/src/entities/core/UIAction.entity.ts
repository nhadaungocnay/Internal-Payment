import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('sys_ui_actions')
export class UIAction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  actionName: string;

  @Column({ type: 'varchar', length: 100 })
  targetModel: string;

  @Column({ type: 'text', nullable: true })
  domainFilter: string;

  @Column({ type: 'varchar', length: 100 })
  viewModes: string;
}
