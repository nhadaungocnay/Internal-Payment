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
