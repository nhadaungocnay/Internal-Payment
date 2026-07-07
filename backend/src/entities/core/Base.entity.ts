import {
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Column,
} from 'typeorm';

export abstract class BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;

  @Column({ type: 'uuid', nullable: true })
  CreatedBy: string;

  @Column({ type: 'uuid', nullable: true })
  UpdatedBy: string;

  @DeleteDateColumn()
  DeletedAt?: Date;
}
