import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';

/**
 * Danh mục Script động cho phép cấu hình Code trực tiếp trên UI (Dynamic Execution)
 */
@Entity('WorkflowScriptRegistry')
export class WorkflowScriptRegistry {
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

  @Column({ type: 'varchar', length: 100, nullable: true }) // Mã Script
  ScriptCode: string;

  @Column({ type: 'varchar', length: 255, nullable: true }) // Tên Script
  ScriptName: string;

  @Column({ type: 'varchar', length: 50, nullable: true }) // Condition / Validator / PostFunction
  ScriptType: string;

  @Column({ type: 'text', nullable: true }) // Đoạn code thực thi nguyên bản (JS/TS)
  SourceCode: string;

  @Column({ type: 'varchar', length: 1000, nullable: true }) // Mô tả tham số đầu vào cho Configuration JSON
  Description: string;
}
