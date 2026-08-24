import { Like, ILike, FindOperator } from 'typeorm';

/**
 * Returns a case-insensitive LIKE operator based on the active database driver.
 * Uses ILike for PostgreSQL and Like for others (SQLite, MySQL, etc. which are naturally case-insensitive with Like).
 */
export function caseInsensitiveLike(value: string): FindOperator<string> {
  // Check environment DB type
  const dbType = process.env.DB_TYPE || 'sqlite';

  if (dbType.toLowerCase() === 'postgres') {
    return ILike(value);
  }

  return Like(value);
}

/**
 * Returns pessimistic_write lock option if the driver supports row locking.
 * Returns empty object for SQLite / better-sqlite3 where row locks are unsupported.
 */
export function getPessimisticLockOption(manager: {
  connection: { options: { type: any } };
}) {
  const type = manager.connection.options.type;
  const isSqlite = type === 'better-sqlite3' || type === 'sqlite';
  return isSqlite ? {} : { lock: { mode: 'pessimistic_write' as const } };
}
