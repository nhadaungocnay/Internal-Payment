import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config();

const dbType = (process.env.DB_TYPE || 'better-sqlite3') as any;

export const AppDataSource = new DataSource(
  dbType === 'postgres'
    ? {
        type: 'postgres',
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        username: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD || 'secretpassword',
        database: process.env.DB_DATABASE || 'internal_payment',
        entities: [path.join(__dirname, 'entities/**/*.entity{.ts,.js}')],
        migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
        synchronize: false,
      }
    : dbType === 'mssql'
      ? {
          type: 'mssql',
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '1433', 10),
          username: process.env.DB_USERNAME || 'sa',
          password: process.env.DB_PASSWORD || 'YourStrong!Passw0rd',
          database: process.env.DB_DATABASE || 'InternalPayment',
          entities: [path.join(__dirname, 'entities/**/*.entity{.ts,.js}')],
          migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
          synchronize: false,
          options: {
            encrypt: false,
            trustServerCertificate: true,
          },
        }
      : {
          type: 'better-sqlite3',
          database: process.env.DB_DATABASE || 'database.sqlite',
          entities: [path.join(__dirname, 'entities/**/*.entity{.ts,.js}')],
          migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
          synchronize: false,
        },
);
