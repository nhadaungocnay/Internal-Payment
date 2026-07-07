import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../core/Base.entity';
import { BudgetPeriod } from '../budget/BudgetPeriod.entity';
import { ApprovalTree } from '../master-data/ApprovalTree.entity';
import { RequestTemplateDetail } from './RequestTemplateDetail.entity';

@Entity('RequestTemplate')
export class RequestTemplate extends BaseEntity {
  @Column({ name: 'TemplateCode', type: 'varchar', length: 255 })
  TemplateCode: string;

  @Column({
    name: 'TemplateName',
    type: 'nvarchar',
    length: 500,
    nullable: true,
  })
  TemplateName: string;

  @Column({ name: 'BudgetPeriodID', type: 'uuid', nullable: true })
  BudgetPeriodID: string;

  @ManyToOne(() => BudgetPeriod)
  @JoinColumn({ name: 'BudgetPeriodID', referencedColumnName: 'id' })
  BudgetPeriod: BudgetPeriod;

  @Column({ name: 'ApprovalTreeID', type: 'uuid', nullable: true })
  ApprovalTreeID: string;

  @ManyToOne(() => ApprovalTree)
  @JoinColumn({ name: 'ApprovalTreeID', referencedColumnName: 'id' })
  ApprovalTree: ApprovalTree;

  @OneToMany(() => RequestTemplateDetail, (detail) => detail.Template, {
    cascade: true,
  })
  Details: RequestTemplateDetail[];
}
