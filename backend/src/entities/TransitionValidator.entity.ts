import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { WorkflowScriptRegistry } from './WorkflowScriptRegistry.entity';

/**
 * Xác thực trước khi chuyển trạng thái (Jira-like)
 */
@Entity('TransitionValidator')
export class TransitionValidator {
  @PrimaryGeneratedColumn('uuid') // ID
  PrimaryKey: string;

  @Column({ type: 'datetime' }) // Ngày tạo
  CreationTimestamp: Date;

  @Column({ type: 'varchar', length: 255 }) // Người tạo
  CreatedBy: string;

  @Column({ type: 'datetime', nullable: true }) // Ngày sửa
  ModificationTimestamp: Date;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Người sửa
  ModifiedBy: string;

  @Column({ type: 'int', nullable: true }) // STT
  SEQ: number;

  @Column({ type: 'uuid', nullable: true }) // Link tới bước chuyển
  WorkflowStatusTransitionID: string;

  @Column({ type: 'uuid', nullable: true }) // Link tới kịch bản thực thi trong WorkflowScriptRegistry
  ScriptID: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Cấu hình JSON
  Configuration: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Lỗi hiển thị cho User
  ErrorMessage: string;

  @ManyToOne(() => WorkflowScriptRegistry)
  @JoinColumn({ name: 'ScriptID' })
  script: WorkflowScriptRegistry;
}
