import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';

@Entity('ApprovalPosition')
export class ApprovalPosition extends BaseEntity {
  @Column({ unique: true })
  PositionCode: string;

  @Column()
  PositionName: string;

  @Column({ type: 'int', default: 100 })
  DefaultPriority: number;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  DefaultLimit: number;

  @Column({ default: true })
  Active: boolean;
}
