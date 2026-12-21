import * as path from 'path';
import { DataSource } from 'typeorm';
import { ALL_ENTITIES } from '../src/entities';

export async function createTestDataSource(entities?: any[]): Promise<DataSource> {
  // ttnb#503: DB_TYPE=mssql runs the same suites against a real SQL
  // Server (schema built by the production migrations) so the
  // pessimistic-lock budget guards are exercised under real row
  // locking instead of SQLite's serialized writes. Unset keeps the
  // in-memory SQLite harness unchanged.
  if (process.env.DB_TYPE === 'mssql') {
    const dataSource = new DataSource({
      type: 'mssql',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '1433', 10),
      username: process.env.DB_USERNAME || 'sa',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_DATABASE || 'InternalPaymentEval',
      entities: entities || ALL_ENTITIES,
      migrations: [path.join(__dirname, '../src/migrations/*{.ts,.js}')],
      migrationsRun: true,
      synchronize: false,
      options: {
        encrypt: process.env.DB_ENCRYPT === 'true',
        trustServerCertificate: true,
        // Emulated MSSQL (amd64 image on arm64 hosts) runs queries far
        // slower than native; tedious defaults (15s) spuriously time
        // out mid-transaction (ttnb#503).
        connectTimeout: 60000,
        requestTimeout: 120000,
      },
    });
    await dataSource.initialize();
    return dataSource;
  }

  const dataSource = new DataSource({
    type: 'better-sqlite3',
    database: ':memory:',
    entities: entities || ALL_ENTITIES,
    synchronize: true,
  });
  await dataSource.initialize();
  return dataSource;
}
