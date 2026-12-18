import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { ALL_ENTITIES } from './entities';

dotenv.config();

// SQL Server only for schema CLI (ttnb#398). SQLite remains available
// only for local migration generation/testing when explicitly requested.
const useSqlite = process.env.DB_TYPE === 'better-sqlite3';

export const AppDataSource = new DataSource(
  useSqlite
    ? {
        type: 'better-sqlite3',
        database: process.env.DB_DATABASE || 'database.sqlite',
        entities: ALL_ENTITIES,
        migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
        synchronize: false,
      }
    : {
        type: 'mssql',
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '1433', 10),
        username: process.env.DB_USERNAME || 'sa',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_DATABASE || 'InternalPayment',
        entities: ALL_ENTITIES,
        migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
        synchronize: false,
        options: {
          connectTimeout: parseInt(
            process.env.DB_CONNECTION_TIMEOUT_MS || '15000',
            10,
          ),
          encrypt:
            process.env.DB_ENCRYPT !== undefined
              ? process.env.DB_ENCRYPT === 'true'
              : process.env.NODE_ENV === 'production',
          trustServerCertificate:
            process.env.DB_TRUST_SERVER_CERT !== undefined
              ? process.env.DB_TRUST_SERVER_CERT === 'true'
              : process.env.NODE_ENV !== 'production',
        },
      },
);
