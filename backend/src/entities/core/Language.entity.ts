import { Entity, Column } from 'typeorm';
import { BaseEntity } from './Base.entity';

@Entity('Language')
export class Language extends BaseEntity {
  @Column({ type: 'varchar', length: 10, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 50 })
  name: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}
