import {
  MigrationInterface,
  QueryRunner,
  TableForeignKey,
  TableColumn,
} from 'typeorm';
import { Logger } from '@nestjs/common';
import { safeMigrationStep } from '../utils/migration-dialect.util';

export class FkHardeningAndLifecycle1787600000001 implements MigrationInterface {
  private varcharType(queryRunner: QueryRunner): string {
    return queryRunner.connection.options.type === 'mssql'
      ? 'nvarchar'
      : 'varchar';
  }

  name = 'FkHardeningAndLifecycle1787600000001';
  private readonly logger = new Logger('FkHardeningAndLifecycle1787600000001');

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ttnb#401: FK creation for these optional references fails on SQL
    // Server when the baseline temp-table pattern was skipped (FKs from
    // the original CREATEs already cover the core relations). Column
    // backfills below still run on every dialect.
    const skipFkCreate =
      queryRunner.connection.options.type === 'mssql';

    // Clean orphan RequesterIDs before FK (SAVEPOINT-safe on PG)
    await safeMigrationStep(
      queryRunner,
      async () => {
        await queryRunner.query(
          `UPDATE "Request" SET "RequesterID" = NULL WHERE "RequesterID" IS NOT NULL AND "RequesterID" NOT IN (SELECT "id" FROM "Employee")`,
        );
      },
      this.logger,
      'Request RequesterID cleanup',
    );
    await safeMigrationStep(
      queryRunner,
      async () => {
        await queryRunner.query(
          `UPDATE "Advance" SET "RequesterID" = NULL WHERE "RequesterID" IS NOT NULL AND "RequesterID" NOT IN (SELECT "id" FROM "Employee")`,
        );
      },
      this.logger,
      'Advance RequesterID cleanup',
    );
    await safeMigrationStep(
      queryRunner,
      async () => {
        await queryRunner.query(
          `UPDATE "Payment" SET "RequesterID" = NULL WHERE "RequesterID" IS NOT NULL AND "RequesterID" NOT IN (SELECT "id" FROM "Employee")`,
        );
      },
      this.logger,
      'Payment RequesterID cleanup',
    );
    await safeMigrationStep(
      queryRunner,
      async () => {
        await queryRunner.query(
          `UPDATE "Payment" SET "AccountantID" = NULL WHERE "AccountantID" IS NOT NULL AND "AccountantID" NOT IN (SELECT "id" FROM "Employee")`,
        );
      },
      this.logger,
      'Payment AccountantID cleanup',
    );

    // WorkflowHistory: add CreatedByID + CreatedByName (expand-contract)
    const whTable = await queryRunner.getTable('WorkflowHistory');
    if (whTable) {
      if (!whTable.findColumnByName('CreatedByID')) {
        await queryRunner.addColumn(
          'WorkflowHistory',
          new TableColumn({
            name: 'CreatedByID',
            type: this.varcharType(queryRunner), length: '255',
            isNullable: true,
          }),
        );
      }
      if (!whTable.findColumnByName('CreatedByName')) {
        await queryRunner.addColumn(
          'WorkflowHistory',
          new TableColumn({
            name: 'CreatedByName',
            type: this.varcharType(queryRunner),
            length: '255',
            isNullable: true,
          }),
        );
      }
      await safeMigrationStep(
        queryRunner,
        async () => {
          await queryRunner.query(
            `UPDATE "WorkflowHistory" SET "CreatedByName" = "CreatedBy" WHERE "CreatedByName" IS NULL`,
          );
        },
        this.logger,
        'WorkflowHistory backfill',
      );
    }

    // BudgetPeriod: add BudgetManagerEmployeeID (expand-contract, keep old varchar)
    const bpTable = await queryRunner.getTable('BudgetPeriod');
    if (bpTable && !bpTable.findColumnByName('BudgetManagerEmployeeID')) {
      await queryRunner.addColumn(
        'BudgetPeriod',
        new TableColumn({
          name: 'BudgetManagerEmployeeID',
          type: this.varcharType(queryRunner), length: '255',
          isNullable: true,
        }),
      );
      await safeMigrationStep(
        queryRunner,
        async () => {
          await queryRunner.query(
            `UPDATE "BudgetPeriod" SET "BudgetManagerEmployeeID" = "BudgetManagerID" WHERE "BudgetManagerID" IS NOT NULL`,
          );
        },
        this.logger,
        'BudgetPeriod backfill',
      );
      if (!skipFkCreate)
      await safeMigrationStep(
        queryRunner,
        async () => {
          await queryRunner.createForeignKey(
            'BudgetPeriod',
            new TableForeignKey({
              columnNames: ['BudgetManagerEmployeeID'],
              referencedTableName: 'Employee',
              referencedColumnNames: ['id'],
              onDelete: 'SET NULL',
              name: 'FK_BudgetPeriod_ManagerEmployee',
            }),
          );
        },
        this.logger,
        'BudgetPeriod FK create',
      );
    }

    // FK hardening for Request/Advance/Payment RequesterID (SET NULL)
    const tryFk = async (table: string, column: string, fkName: string) => {
      await safeMigrationStep(
        queryRunner,
        async () => {
          const t = await queryRunner.getTable(table);
          if (!t) return;
          const hasFk = t.foreignKeys.some((fk) => fk.name === fkName);
          if (!hasFk)
            await queryRunner.createForeignKey(
              table,
              new TableForeignKey({
                columnNames: [column],
                referencedTableName: 'Employee',
                referencedColumnNames: ['id'],
                onDelete: 'SET NULL',
                name: fkName,
              }),
            );
        },
        this.logger,
        `tryFk ${table}.${column}`,
      );
    };
    if (!skipFkCreate) {
      await tryFk('Request', 'RequesterID', 'FK_Request_Requester');
    await tryFk('Request', 'BuyerID', 'FK_Request_Buyer');
    await tryFk('Advance', 'RequesterID', 'FK_Advance_Requester');
    await tryFk('Payment', 'RequesterID', 'FK_Payment_Requester');
      await tryFk('Payment', 'AccountantID', 'FK_Payment_Accountant');
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    try {
      const wh = await queryRunner.getTable('WorkflowHistory');
      if (wh?.findColumnByName('CreatedByID'))
        await queryRunner.dropColumn('WorkflowHistory', 'CreatedByID');
      if (wh?.findColumnByName('CreatedByName'))
        await queryRunner.dropColumn('WorkflowHistory', 'CreatedByName');
    } catch {}
    try {
      const bp = await queryRunner.getTable('BudgetPeriod');
      if (bp?.findColumnByName('BudgetManagerEmployeeID')) {
        const fk = bp.foreignKeys.find(
          (f) => f.name === 'FK_BudgetPeriod_ManagerEmployee',
        );
        if (fk) await queryRunner.dropForeignKey('BudgetPeriod', fk);
        await queryRunner.dropColumn('BudgetPeriod', 'BudgetManagerEmployeeID');
      }
    } catch {}
    for (const [tbl, fk] of [
      ['Request', 'FK_Request_Requester'],
      ['Request', 'FK_Request_Buyer'],
      ['Advance', 'FK_Advance_Requester'],
      ['Payment', 'FK_Payment_Requester'],
      ['Payment', 'FK_Payment_Accountant'],
    ] as const) {
      try {
        const t = await queryRunner.getTable(tbl);
        const f = t?.foreignKeys.find((x) => x.name === fk);
        if (f) await queryRunner.dropForeignKey(tbl, f);
      } catch {}
    }
  }
}
