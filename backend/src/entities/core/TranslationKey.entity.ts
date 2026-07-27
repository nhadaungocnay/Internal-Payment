import { Entity, Column } from 'typeorm';
import { BaseEntity } from './Base.entity';

@Entity('TranslationKey')
export class TranslationKey extends BaseEntity {
  @Column({ type: 'varchar', length: 255, unique: true })
  key: string;
}
