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

  @Column({ default: false })
  CanRead: boolean;

  @Column({ default: false })
  CanCreate: boolean;

  @Column({ default: false })
  CanUpdate: boolean;

  @Column({ default: false })
  CanDelete: boolean;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
