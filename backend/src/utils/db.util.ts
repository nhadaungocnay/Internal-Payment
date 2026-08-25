import { Like, ILike, FindOperator } from 'typeorm';

export interface DatabaseConnectionHolder {
  connection?: { options?: { type?: any } };
  options?: { type?: any };
}

/**
 * Returns a case-insensitive LIKE operator based on the active database driver connection.
 * Uses ILike for PostgreSQL and Like for others (SQLite, MySQL, etc.).
 * Reads manager.connection.options.type or dataSource.options.type (does NOT read process.env.DB_TYPE).
 */
export function caseInsensitiveLike(
  value: string,
  managerOrDataSource?: DatabaseConnectionHolder | null,
): FindOperator<string> {
  const type =
    managerOrDataSource?.connection?.options?.type ||
    managerOrDataSource?.options?.type;

  if (type === 'postgres') {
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
  const type = manager?.connection?.options?.type;
  const isSqlite = type === 'better-sqlite3' || type === 'sqlite';
  return isSqlite ? {} : { lock: { mode: 'pessimistic_write' as const } };
}
