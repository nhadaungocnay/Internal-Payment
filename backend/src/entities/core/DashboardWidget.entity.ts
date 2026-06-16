import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('sys_dashboard_widgets')
export class DashboardWidget {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  widgetName: string;

  @Column({ type: 'varchar', length: 50 })
  widgetType: string;

  @Column({ type: 'varchar', length: 100 })
  targetModel: string;

  @Column({ type: 'text' })
  domainQuery: string;
}
