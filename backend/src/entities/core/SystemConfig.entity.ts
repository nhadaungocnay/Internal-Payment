import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('SystemConfig')
export class SystemConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  ConfigKey: string;

  @Column({ type: 'text' })
  ConfigValue: string;

  @Column({ type: 'varchar', length: 50 })
  DataType: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  Description: string;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
