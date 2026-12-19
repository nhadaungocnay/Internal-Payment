import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';

/**
 * DB-backed refresh tokens (ttnb#420 / FIX-15): only a SHA-256 hash of
 * the opaque token is stored. Rotation marks the old row revoked with a
 * pointer to its replacement; reuse of a rotated token revokes the user.
 */
@Entity('RefreshToken')
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  UserID: string;

  @Index()
  @Column({ unique: true })
  TokenHash: string;

  @Column({ type: 'datetime' })
  ExpiresAt: Date;

  @Column({ type: 'datetime', nullable: true })
  RevokedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  ReplacedByID: string | null;

  @CreateDateColumn()
  CreatedAt: Date;
}
