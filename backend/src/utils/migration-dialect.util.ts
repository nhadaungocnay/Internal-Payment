import { Logger } from '@nestjs/common';
import { QueryRunner } from 'typeorm';

/**
 * Normalizes SQLite-generated DDL for PostgreSQL compatibility when running
 * InitBaseline against an empty PostgreSQL database.
 */
export function normalizeSqliteDdlForPostgres(sql: string): string {
  let out = sql
    .replace(/datetime\('now'\)/gi, 'CURRENT_TIMESTAMP')
    .replace(/\bdatetime\b/gi, 'timestamp')
    .replace(
      /boolean(\s+NOT NULL)?\s+DEFAULT\s+\(1\)/gi,
      'boolean$1 DEFAULT true',
    )
    .replace(
      /boolean(\s+NOT NULL)?\s+DEFAULT\s+\(0\)/gi,
      'boolean$1 DEFAULT false',
    );
  if (/CREATE TABLE\s+"temporary_/i.test(out)) {
    out = out.replace(
      /CONSTRAINT\s+"UQ_([a-f0-9]+)"/gi,
      'CONSTRAINT "UQ_tmp_$1"',
    );
  }
  if (/^\s*DROP TABLE\s+"[^"]+"\s*;?\s*$/i.test(out)) {
    out = out.replace(/;\s*$/, '') + ' CASCADE';
  }
  return out;
}

/**
 * Normalizes SQLite-generated DDL for SQL Server (MSSQL) compatibility.
 */
export function normalizeSqliteDdlForMssql(sql: string): string {
  let out = sql
    .replace(/datetime\('now'\)/gi, 'GETUTCDATE()')
    .replace(/\bdatetime\b/gi, 'datetime2')
    .replace(/\bboolean\b/gi, 'bit')
    .replace(/\btext\b/gi, 'nvarchar(max)')
    .replace(/\bvarchar\b(?!\s*\()/gi, 'nvarchar(255)');
  if (/^\s*DROP TABLE\s+"[^"]+"\s+CASCADE\s*;?\s*$/i.test(out)) {
    out = out.replace(/\s+CASCADE/i, '');
  }
  return out;
}

export async function runDialectSql(
  queryRunner: QueryRunner,
  sql: string,
): Promise<unknown> {
  const dbType = queryRunner.connection.options.type;
  const finalSql =
    dbType === 'postgres'
      ? normalizeSqliteDdlForPostgres(sql)
      : dbType === 'mssql'
        ? normalizeSqliteDdlForMssql(sql)
        : sql;
  return queryRunner.query(finalSql);
}

/**
 * Wraps optional migration statements in a PostgreSQL SAVEPOINT so a caught
 * error does not poison the surrounding migration transaction (SQLSTATE 25P02).
 */
export async function safeMigrationStep(
  queryRunner: QueryRunner,
  fn: () => Promise<void>,
  logger?: Logger,
  label?: string,
): Promise<void> {
  const isPostgres = queryRunner.connection.options.type === 'postgres';
  if (isPostgres) {
    await queryRunner.query('SAVEPOINT sp_mig_step');
  }
  try {
    await fn();
    if (isPostgres) {
      await queryRunner.query('RELEASE SAVEPOINT sp_mig_step');
    }
  } catch (e: any) {
    if (isPostgres) {
      await queryRunner.query('ROLLBACK TO SAVEPOINT sp_mig_step');
    }
    if (logger && label) {
      logger.warn(`${label}: ${e?.message || e}`);
    }
  }
}
