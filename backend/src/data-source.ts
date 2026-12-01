import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { ALL_ENTITIES } from './entities';

dotenv.config();

const dbType = (process.env.DB_TYPE || 'better-sqlite3') as any;

export const AppDataSource = new DataSource(
  dbType === 'postgres'
    ? {
        type: 'postgres',
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        username: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_DATABASE || 'internal_payment',
        entities: ALL_ENTITIES,
        migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
        synchronize: false,
      }
    : dbType === 'mssql'
      ? {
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
            encrypt:
              process.env.DB_ENCRYPT !== undefined
                ? process.env.DB_ENCRYPT === 'true'
                : process.env.NODE_ENV === 'production',
            trustServerCertificate:
              process.env.DB_TRUST_SERVER_CERT !== undefined
                ? process.env.DB_TRUST_SERVER_CERT === 'true'
                : process.env.NODE_ENV !== 'production',
          },
        }
      : {
          type: 'better-sqlite3',
          database: process.env.DB_DATABASE || 'database.sqlite',
          entities: ALL_ENTITIES,
          migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
          synchronize: false,
        },
);
