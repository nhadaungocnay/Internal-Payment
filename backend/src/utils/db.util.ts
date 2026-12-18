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


/**
 * SQL Server lock timeout for the current session (ttnb#399).
 * No-op on non-MSSQL drivers (SQLite tests / legacy).
 */
export async function setSqlServerLockTimeout(
  manager: { connection?: { options?: { type?: any } }; query: (sql: string) => Promise<any> },
  timeoutMs = 2000,
): Promise<void> {
  const type = (manager as any)?.connection?.options?.type;
  if (type !== 'mssql') return;
  const safe = Math.max(0, Math.floor(timeoutMs));
  await manager.query(`SET LOCK_TIMEOUT ${safe}`);
}

function isSqlServerDeadlock(err: any): boolean {
  const num =
    err?.number ?? err?.code ?? err?.originalError?.number ?? err?.cause?.number;
  return num === 1205 || num === 1222 || String(err?.message || '').includes('deadlock');
}

/**
 * Retry an operation when SQL Server chooses it as a deadlock victim
 * (error 1205) or lock request times out (1222). Other errors rethrow.
 */
export async function withSqlServerDeadlockRetry<T>(
  fn: () => Promise<T>,
  attempts = 3,
): Promise<T> {
  let lastErr: any;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastErr = err;
      if (!isSqlServerDeadlock(err) || i === attempts - 1) throw err;
      await new Promise((r) => setTimeout(r, 50 * (i + 1)));
    }
  }
  throw lastErr;
}
