import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableIndex,
  TableForeignKey,
} from 'typeorm';
import { Logger } from '@nestjs/common';
import { safeMigrationStep } from '../utils/migration-dialect.util';

export class CreatePayrollModule1787600000002 implements MigrationInterface {
  name = 'CreatePayrollModule1787600000002';
  private readonly logger = new Logger('CreatePayrollModule1787600000002');

  public async up(queryRunner: QueryRunner): Promise<void> {
    const isPostgres = queryRunner.connection.options.type === 'postgres';
    const isMssql = queryRunner.connection.options.type === 'mssql';
    // FK columns must match the normalized nvarchar(255) PKs on SQL Server.
    const idType = isPostgres ? 'uuid' : isMssql ? 'nvarchar' : 'varchar';
    const nowDefault = isPostgres
      ? 'now()'
      : isMssql
        ? '(GETUTCDATE())'
        : "(datetime('now'))";
    if (isPostgres) {
      await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    }

    // 1. Create Payroll Table (Master)
    const payrollExists = await queryRunner.hasTable('Payroll');
    if (!payrollExists) {
      await queryRunner.createTable(
        new Table({
          name: 'Payroll',
          columns: [
            {
              name: 'id',
              type: idType,
              isPrimary: true,
              isGenerated: false,
              default: isPostgres
                ? 'uuid_generate_v4()'
                : isMssql
                  ? 'NEWID()'
                  : undefined,
            },
            {
              name: 'TransactionNodeID',
              type: idType,
              isNullable: true,
            },
            {
              name: 'Title',
              type: idType,
              length: '255',
              isNullable: false,
            },
            {
              name: 'RequesterID',
              type: idType,
              isNullable: true,
            },
            {
              name: 'TotalAmount',
              type: isPostgres ? 'numeric' : 'decimal',
              precision: 18,
              scale: 3,
              default: 0,
              isNullable: false,
            },
            {
              name: 'Description',
              type: 'text',
              isNullable: true,
            },
            {
              name: 'CreatedBy',
              type: idType,
              isNullable: true,
            },
            {
              name: 'UpdatedBy',
              type: idType,
              isNullable: true,
            },
            {
              name: 'CreatedAt',
              type: isPostgres ? 'timestamptz' : 'datetime',
              default: nowDefault,
              isNullable: false,
            },
            {
              name: 'UpdatedAt',
              type: isPostgres ? 'timestamptz' : 'datetime',
              default: nowDefault,
              isNullable: false,
            },
            {
              name: 'DeletedAt',
              type: isPostgres ? 'timestamptz' : 'datetime',
              isNullable: true,
            },
          ],
        }),
        true,
      );

      // Indexes for Payroll
      await queryRunner.createIndex(
        'Payroll',
        new TableIndex({
          name: 'IDX_Payroll_TransactionNodeID',
          columnNames: ['TransactionNodeID'],
        }),
      );
      await queryRunner.createIndex(
        'Payroll',
        new TableIndex({
          name: 'IDX_Payroll_RequesterID',
          columnNames: ['RequesterID'],
        }),
      );

      // FK to Transaction
      await safeMigrationStep(
        queryRunner,
        async () => {
          await queryRunner.createForeignKey(
            'Payroll',
            new TableForeignKey({
              name: 'FK_Payroll_TransactionNode',
              columnNames: ['TransactionNodeID'],
              referencedTableName: 'Transaction',
              referencedColumnNames: ['id'],
              onDelete: 'SET NULL',
            }),
          );
        },
        this.logger,
        'FK_Payroll_TransactionNode',
      );
    }

    // 2. Create PayrollDetail Table (Detail)
    const detailExists = await queryRunner.hasTable('PayrollDetail');
    if (!detailExists) {
      await queryRunner.createTable(
        new Table({
          name: 'PayrollDetail',
          columns: [
            {
              name: 'id',
              type: idType,
              isPrimary: true,
              isGenerated: false,
              default: isPostgres
                ? 'uuid_generate_v4()'
                : isMssql
                  ? 'NEWID()'
                  : undefined,
            },
            {
              name: 'PayrollID',
              type: idType,
              isNullable: false,
            },
            {
              name: 'Description',
              type: idType,
              length: '255',
              isNullable: false,
            },
            {
              name: 'BudgetPeriodID',
              type: idType,
              isNullable: false,
            },
            {
              name: 'Amount',
              type: isPostgres ? 'numeric' : 'decimal',
              precision: 18,
              scale: 3,
              default: 0,
              isNullable: false,
            },
            {
              name: 'SortOrder',
              type: 'int',
              default: 0,
              isNullable: false,
            },
            {
              name: 'BudgetCheckStatus',
              type: idType,
              length: '50',
              default: "'PENDING'",
              isNullable: false,
            },
            {
              name: 'BudgetCheckMessage',
              type: 'text',
              isNullable: true,
            },
            {
              name: 'BudgetCheckedAt',
              type: isPostgres ? 'timestamptz' : 'datetime',
              isNullable: true,
            },
            {
              name: 'CreatedBy',
              type: idType,
              isNullable: true,
            },
            {
              name: 'UpdatedBy',
              type: idType,
              isNullable: true,
            },
            {
              name: 'CreatedAt',
              type: isPostgres ? 'timestamptz' : 'datetime',
              default: nowDefault,
              isNullable: false,
            },
            {
              name: 'UpdatedAt',
              type: isPostgres ? 'timestamptz' : 'datetime',
              default: nowDefault,
              isNullable: false,
            },
            {
              name: 'DeletedAt',
              type: isPostgres ? 'timestamptz' : 'datetime',
              isNullable: true,
            },
          ],
        }),
        true,
      );

      // Indexes for PayrollDetail
      await queryRunner.createIndex(
        'PayrollDetail',
        new TableIndex({
          name: 'IDX_PayrollDetail_PayrollID',
          columnNames: ['PayrollID'],
        }),
      );
      await queryRunner.createIndex(
        'PayrollDetail',
        new TableIndex({
          name: 'IDX_PayrollDetail_BudgetPeriodID',
          columnNames: ['BudgetPeriodID'],
        }),
      );

      // FK to Payroll (CASCADE)
      await safeMigrationStep(
        queryRunner,
        async () => {
          await queryRunner.createForeignKey(
            'PayrollDetail',
            new TableForeignKey({
              name: 'FK_PayrollDetail_Payroll',
              columnNames: ['PayrollID'],
              referencedTableName: 'Payroll',
              referencedColumnNames: ['id'],
              onDelete: 'CASCADE',
            }),
          );
        },
        this.logger,
        'FK_PayrollDetail_Payroll',
      );

      // FK to BudgetPeriod (RESTRICT/NO ACTION)
      await safeMigrationStep(
        queryRunner,
        async () => {
          await queryRunner.createForeignKey(
            'PayrollDetail',
            new TableForeignKey({
              name: 'FK_PayrollDetail_BudgetPeriod',
              columnNames: ['BudgetPeriodID'],
              referencedTableName: 'BudgetPeriod',
              referencedColumnNames: ['id'],
              onDelete: 'NO ACTION',
            }),
          );
        },
        this.logger,
        'FK_PayrollDetail_BudgetPeriod',
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('PayrollDetail', true);
    await queryRunner.dropTable('Payroll', true);
  }
}
