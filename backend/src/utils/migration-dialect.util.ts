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
    .replace(/\bvarchar\((\d+)\)/gi, 'nvarchar($1)')
    .replace(/\bvarchar\b(?!\s*\()/gi, 'nvarchar(255)')
    .replace(/\buuid\b/gi, 'nvarchar(255)')
    // PK columns generated from sqlite have no default; SQL Server needs
    // NEWID() so app inserts without an id do not insert NULL.
    .replace(
      /(nvarchar\(255\)|varchar\(255\)) PRIMARY KEY NOT NULL/gi,
      '$1 NOT NULL PRIMARY KEY DEFAULT (NEWID())',
    );
  if (/^\s*DROP TABLE\s+"[^"]+"\s+CASCADE\s*;?\s*$/i.test(out)) {
    out = out.replace(/\s+CASCADE/i, '');
  }
  // Temporary-table pattern reuses constraint names from the original
  // table, which SQL Server stores database-wide per name -> rename them.
  if (/CREATE TABLE\s+"temporary_/i.test(out)) {
    out = out
      .replace(/CONSTRAINT\s+"UQ_([a-f0-9]+)"/gi, 'CONSTRAINT "UQ_tmp_$1"')
      .replace(/CONSTRAINT\s+"FK_([a-f0-9]+)"/gi, 'CONSTRAINT "FK_tmp_$1"');
  }
  // SQLite DROP INDEX without ON <table> is invalid T-SQL. In the
  // baseline temp-table pattern these indexes belong to the table that
  // was just dropped (indexes go with it) or are recreated right after,
  // and SQL Server index names are per-table scoped. Safe to skip.
  if (/^\s*DROP INDEX\s+"[^"]+"\s*;?\s*$/i.test(out)) {
    return 'SELECT 1 AS skipped_drop_index';
  }
  // --- Temp-table recreation pattern (ttnb#401) ---
  // The sqlite-generated baseline recreates some tables via
  // CREATE temporary_X / INSERT..SELECT / DROP X / RENAME. On SQL Server
  // the DROP fails while other tables hold FKs to X, and the recreated
  // schema differs only in constraints already present on X. For a fresh
  // MSSQL install the original CREATE TABLE statements already produced
  // X, so the whole dance is skipped (stateful: remember the temp table
  // from its INSERT..SELECT until its RENAME).
  const st = (globalThis as any).__mssqlTempPattern || ((globalThis as any).__mssqlTempPattern = { pending: null as string | null });
  const insertTarget = out.match(/INSERT INTO\s+"temporary_([^"]+)"/i);
  if (insertTarget) {
    st.pending = insertTarget[1];
    return 'SELECT 1 AS skipped_temp_insert';
  }
  if (/CREATE TABLE\s+"temporary_/i.test(out)) {
    return 'SELECT 1 AS skipped_temp_create';
  }
  const dropMatch = out.match(/^\s*DROP TABLE\s+"([^"]+)"\s*;?\s*$/i);
  if (dropMatch && st.pending === dropMatch[1]) {
    return 'SELECT 1 AS skipped_temp_drop';
  }
  const renameMatch = out.match(
    /ALTER TABLE\s+"temporary_([^"]+)"\s+RENAME TO\s+"([^"]+)"/i,
  );
  if (renameMatch) {
    st.pending = null;
    return 'SELECT 1 AS skipped_temp_rename';
  }
  // DROP INDEX without ON <table> is invalid T-SQL; indexes of the
  // recreated table are recreated right after with an existence guard.
  if (/^\s*DROP INDEX\s+"[^"]+"\s*;?\s*$/i.test(out)) {
    return 'SELECT 1 AS skipped_drop_index';
  }
  const createIndex = out.match(
    /CREATE (UNIQUE )?INDEX\s+"([^"]+)"\s+ON\s+"([^"]+)"\s+(\([^\)]*\))\s*;?\s*$/i,
  );
  if (createIndex && !/temporary_/i.test(out)) {
    const unique = createIndex[1] ? 'UNIQUE ' : '';
    const idxName = createIndex[2];
    const tbl = createIndex[3];
    const cols = createIndex[4];
    const bracket = (s: string) => '[' + s.replace(/"/g, '') + ']';
    const colsBracketed = cols.replace(/"([^"]+)"/g, '[$1]');
    return `IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = '${idxName}' AND object_id = OBJECT_ID('${tbl}')) EXEC('CREATE ${unique}INDEX ${bracket(idxName)} ON ${bracket(tbl)} ${colsBracketed}')`;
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
  const dbType = queryRunner.connection.options.type;
  const isPostgres = dbType === 'postgres';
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
