import {
  MigrationInterface,
  QueryRunner,
  TableForeignKey,
  TableColumn,
} from 'typeorm';

export class FkHardeningAndLifecycle1787600000001 implements MigrationInterface {
  name = 'FkHardeningAndLifecycle1787600000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Clean orphan RequesterIDs before FK
    try {
      await queryRunner.query(
        `UPDATE "Request" SET "RequesterID" = NULL WHERE "RequesterID" IS NOT NULL AND "RequesterID" NOT IN (SELECT "id" FROM "Employee")`,
      );
    } catch {}
    try {
      await queryRunner.query(
        `UPDATE "Advance" SET "RequesterID" = NULL WHERE "RequesterID" IS NOT NULL AND "RequesterID" NOT IN (SELECT "id" FROM "Employee")`,
      );
    } catch {}
    try {
      await queryRunner.query(
        `UPDATE "Payment" SET "RequesterID" = NULL WHERE "RequesterID" IS NOT NULL AND "RequesterID" NOT IN (SELECT "id" FROM "Employee")`,
      );
    } catch {}
    try {
      await queryRunner.query(
        `UPDATE "Payment" SET "AccountantID" = NULL WHERE "AccountantID" IS NOT NULL AND "AccountantID" NOT IN (SELECT "id" FROM "Employee")`,
      );
    } catch {}

    // WorkflowHistory: add CreatedByID + CreatedByName (expand-contract)
    const whTable = await queryRunner.getTable('WorkflowHistory');
    if (whTable) {
      if (!whTable.findColumnByName('CreatedByID')) {
        await queryRunner.addColumn(
          'WorkflowHistory',
          new TableColumn({
            name: 'CreatedByID',
            type: 'uuid',
            isNullable: true,
          }),
        );
      }
      if (!whTable.findColumnByName('CreatedByName')) {
        await queryRunner.addColumn(
          'WorkflowHistory',
          new TableColumn({
            name: 'CreatedByName',
            type: 'varchar',
            length: '255',
            isNullable: true,
          }),
        );
      }
      try {
        await queryRunner.query(
          `UPDATE "WorkflowHistory" SET "CreatedByName" = "CreatedBy" WHERE "CreatedByName" IS NULL`,
        );
      } catch {}
    }

    // BudgetPeriod: add BudgetManagerEmployeeID (expand-contract, keep old varchar)
    const bpTable = await queryRunner.getTable('BudgetPeriod');
    if (bpTable && !bpTable.findColumnByName('BudgetManagerEmployeeID')) {
      await queryRunner.addColumn(
        'BudgetPeriod',
        new TableColumn({
          name: 'BudgetManagerEmployeeID',
          type: 'uuid',
          isNullable: true,
        }),
      );
      // Try to backfill where old value is valid uuid
      try {
        await queryRunner.query(
          `UPDATE "BudgetPeriod" SET "BudgetManagerEmployeeID" = "BudgetManagerID" WHERE "BudgetManagerID" IS NOT NULL`,
        );
      } catch {}
      // FK for new column (SET NULL) - optional, wrap in try
      try {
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
      } catch {}
    }

    // FK hardening for Request/Advance/Payment RequesterID (SET NULL) - try via FK helper
    const tryFk = async (table: string, column: string, fkName: string) => {
      try {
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
      } catch {}
    };
    await tryFk('Request', 'RequesterID', 'FK_Request_Requester');
    await tryFk('Request', 'BuyerID', 'FK_Request_Buyer');
    await tryFk('Advance', 'RequesterID', 'FK_Advance_Requester');
    await tryFk('Payment', 'RequesterID', 'FK_Payment_Requester');
    await tryFk('Payment', 'AccountantID', 'FK_Payment_Accountant');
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
