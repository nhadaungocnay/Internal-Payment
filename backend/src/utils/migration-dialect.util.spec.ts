import {
  normalizeSqliteDdlForPostgres,
  normalizeSqliteDdlForMssql,
} from './migration-dialect.util';

describe('migration-dialect.util', () => {
  it('normalizes SQLite DDL for PostgreSQL without breaking nullable booleans or temporary UQ', () => {
    const sql =
      'CREATE TABLE "temporary_Employee" ("id" varchar PRIMARY KEY NOT NULL, "IsSystem" boolean DEFAULT (0), "CreatedAt" datetime NOT NULL DEFAULT (datetime(\'now\')), CONSTRAINT "UQ_abc123" UNIQUE ("Code"))';
    const pg = normalizeSqliteDdlForPostgres(sql);
    expect(pg).toContain('"IsSystem" boolean DEFAULT false');
    expect(pg).toContain('timestamp NOT NULL DEFAULT (CURRENT_TIMESTAMP)');
    expect(pg).toContain('CONSTRAINT "UQ_tmp_abc123"');
  });

  it('normalizes SQLite DDL for SQL Server (MSSQL)', () => {
    const sql =
      'CREATE TABLE "User" ("id" varchar PRIMARY KEY NOT NULL, "Active" boolean NOT NULL DEFAULT (1), "Note" text, "CreatedAt" datetime NOT NULL DEFAULT (datetime(\'now\')))';
    const mssql = normalizeSqliteDdlForMssql(sql);
    expect(mssql).toContain('"id" nvarchar(255) NOT NULL PRIMARY KEY DEFAULT (NEWID())');
    expect(mssql).toContain('"Active" bit NOT NULL DEFAULT (1)');
    expect(mssql).toContain('"Note" nvarchar(max)');
    expect(mssql).toContain('datetime2 NOT NULL DEFAULT (GETUTCDATE())');
  });
});
