import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('WorkflowScriptRegistry')
export class WorkflowScriptRegistry {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'ScriptCode', type: 'varchar', length: 255 })
  ScriptCode: string;

  @Column({ name: 'ScriptName', type: 'varchar', length: 500, nullable: true })
  ScriptName: string;

  @Column({ name: 'Description', type: 'text', nullable: true })
  Description: string;

  @Column({ name: 'ScriptType', type: 'varchar', length: 50, nullable: true })
  ScriptType: string; // CONDITION / VALIDATOR / POST_FUNCTION

  @Column({ name: 'ScriptContent', type: 'text', nullable: true })
  ScriptContent: string;

  @Column({ name: 'Active', type: 'boolean', default: true })
  Active: boolean;

  @Column({ name: 'IsSystem', type: 'boolean', default: false, nullable: true })
  IsSystem: boolean;

  @Column({ name: 'Category', type: 'varchar', length: 100, nullable: true })
  Category?: string | null;

  @Column({ name: 'Tags', type: 'simple-json', nullable: true })
  Tags?: string[] | null;

  @Column({ name: 'RecipeGroup', type: 'varchar', length: 100, nullable: true })
  RecipeGroup?: string | null;

  @Column({ name: 'RecipeRole', type: 'varchar', length: 50, nullable: true })
  RecipeRole?: string | null;
}
