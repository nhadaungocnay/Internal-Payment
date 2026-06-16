import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('sys_ui_views')
export class UIView {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  viewName: string;

  @Column({ type: 'varchar', length: 100 })
  targetModel: string;

  @Column({ type: 'varchar', length: 20 })
  viewType: string;

  @Column({ type: 'text' })
  architectureXML: string;
}
