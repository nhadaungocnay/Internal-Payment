import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('Attachment')
export class Attachment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 500 })
  FileName: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  FileExtension: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  MimeType: string;

  @Column({ type: 'int', nullable: true })
  FileSize: number;

  @Column({ type: 'varchar', length: 1000 })
  StoragePath: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  ReferenceModel: string;

  @Column({ type: 'uuid', nullable: true })
  ReferenceID: string;

  @Column({ type: 'uuid' })
  UploadedBy: string;

  @CreateDateColumn()
  CreatedAt: Date;

  @UpdateDateColumn()
  UpdatedAt: Date;
}
