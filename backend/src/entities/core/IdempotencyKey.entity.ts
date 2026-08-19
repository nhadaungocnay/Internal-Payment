import { Entity, Column, PrimaryColumn, CreateDateColumn } from 'typeorm';

@Entity('IdempotencyKey')
export class IdempotencyKey {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id: string; // The idempotency key (e.g. user_id:client_key)

  @Column({ type: 'varchar', length: 20, default: 'PROCESSING' })
  status: string; // PROCESSING, COMPLETED

  @Column({ type: 'simple-json', nullable: true })
  response: any; // Stored response

  @Column({ type: 'bigint' })
  expiresAt: number; // Expiration timestamp in milliseconds

  @CreateDateColumn()
  createdAt: Date;
}
