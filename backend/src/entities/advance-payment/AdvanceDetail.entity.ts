import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { Advance } from './Advance.entity';

@Entity('AdvanceDetail')
export class AdvanceDetail extends BaseEntity {
  @Column({ name: 'AdvanceID', type: 'uuid' })
  AdvanceID: string;

  @ManyToOne(() => Advance, (adv) => adv.Details, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'AdvanceID', referencedColumnName: 'id' })
  Advance: Advance;

  @Column({ name: 'Description', type: 'varchar', length: 500, nullable: true })
  Description: string;

  @Column({
    name: 'Amount',
    type: 'numeric',
    precision: 18,
    scale: 2,
    default: 0,
  })
  Amount: number;
}
