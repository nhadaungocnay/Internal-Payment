import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('JobSchedule')
export class JobSchedule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  JobCode: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  JobName: string;

  @Column({ type: 'varchar', length: 50 })
  CronExpression: string;

  @Column({ type: 'boolean', default: true })
  Active: boolean;

  @Column({ type: 'datetime', nullable: true })
  LastRun: Date;

  @Column({ type: 'varchar', length: 50, nullable: true })
  LastStatus: string;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
