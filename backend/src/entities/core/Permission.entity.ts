import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('core_permissions')
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  permissionCode: string;

  @Column({ type: 'varchar', length: 50 })
  moduleName: string;
}
