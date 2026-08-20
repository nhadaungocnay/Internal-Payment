import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('NotificationTemplate')
export class NotificationTemplate {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  TemplateCode: string;

  @Column({ type: 'varchar', length: 255 })
  TemplateName: string;

  @Column({ type: 'varchar', length: 20 })
  Channel: 'IN_APP' | 'EMAIL';

  @Column({ type: 'varchar', length: 500, nullable: true })
  TitleTemplate: string;

  @Column({ type: 'text' })
  BodyTemplate: string;

  @Column({ type: 'boolean', default: false })
  IsPreset: boolean;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
