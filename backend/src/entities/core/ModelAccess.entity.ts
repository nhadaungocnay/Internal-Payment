import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('ModelAccess')
export class ModelAccess {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  RoleID: string;

  @Column({ type: 'varchar', length: 255 })
  ModelName: string;

  @Column({ type: 'boolean', default: false })
  CanRead: boolean;

  @Column({ type: 'boolean', default: false })
  CanCreate: boolean;

  @Column({ type: 'boolean', default: false })
  CanUpdate: boolean;

  @Column({ type: 'boolean', default: false })
  CanDelete: boolean;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
