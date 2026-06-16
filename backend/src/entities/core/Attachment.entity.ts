import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('sys_attachments')
export class Attachment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50 })
  referenceType: string;

  @Column({ type: 'uuid' })
  referenceId: string;

  @Column({ type: 'varchar', length: 255 })
  fileName: string;

  @Column({ type: 'int' })
  fileSize: number;

  @Column({ type: 'varchar', length: 50 })
  mimeType: string;

  @Column({ type: 'varchar', length: 500 })
  storageUrl: string;

  @Column({ type: 'uuid', nullable: true })
  uploadedBy: string;

  @CreateDateColumn()
  createdAt: Date;
}
