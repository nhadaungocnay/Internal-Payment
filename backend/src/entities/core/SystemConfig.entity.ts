import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('sys_config')
export class SystemConfig {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  configKey: string;

  @Column({ type: 'text' })
  configValue: string;

  @Column({ type: 'varchar', length: 20, default: 'string' })
  dataType: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string;
}
