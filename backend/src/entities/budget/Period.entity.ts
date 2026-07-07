import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('Period')
export class Period {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'int', nullable: true })
  PeriodCode: number;

  @Column({ length: 500, nullable: true })
  PeriodName: string;

  @Column({ type: 'date', nullable: true })
  BeginDate: Date;

  @Column({ type: 'date', nullable: true })
  EndDate: Date;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
