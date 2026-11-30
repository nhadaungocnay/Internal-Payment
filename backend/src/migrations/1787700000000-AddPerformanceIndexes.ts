import { MigrationInterface, QueryRunner, TableIndex } from 'typeorm';
import { Logger } from '@nestjs/common';
import { safeMigrationStep } from '../utils/migration-dialect.util';

const INDEX_SPECS: Array<{ table: string; name: string; column: string }> = [
  {
    table: 'Transaction',
    name: 'IDX_Transaction_StatusID',
    column: 'StatusID',
  },
  {
    table: 'Transaction',
    name: 'IDX_Transaction_CreatedBy',
    column: 'CreatedBy',
  },
  {
    table: 'Transaction',
    name: 'IDX_Transaction_CurrentApproverID',
    column: 'CurrentApproverID',
  },
  {
    table: 'Transaction',
    name: 'IDX_Transaction_TransactionTypeID',
    column: 'TransactionTypeID',
  },
  {
    table: 'Payment',
    name: 'IDX_Payment_TransactionNodeID',
    column: 'TransactionNodeID',
  },
  {
    table: 'Payment',
    name: 'IDX_Payment_BudgetPeriodID',
    column: 'BudgetPeriodID',
  },
  { table: 'Payment', name: 'IDX_Payment_RequesterID', column: 'RequesterID' },
  { table: 'Notification', name: 'IDX_Notification_UserID', column: 'UserID' },
  { table: 'Notification', name: 'IDX_Notification_IsRead', column: 'IsRead' },
  {
    table: 'TransactionAuditLog',
    name: 'IDX_TransactionAuditLog_TransactionID',
    column: 'TransactionID',
  },
];

export class AddPerformanceIndexes1787700000000 implements MigrationInterface {
  name = 'AddPerformanceIndexes1787700000000';
  private readonly logger = new Logger('AddPerformanceIndexes1787700000000');

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const spec of INDEX_SPECS) {
      await safeMigrationStep(
        queryRunner,
        async () => {
          const table = await queryRunner.getTable(spec.table);
          if (!table) return;
          const exists = table.indices.some(
            (i) => i.name === spec.name || i.columnNames.includes(spec.column),
          );
          if (!exists) {
            await queryRunner.createIndex(
              spec.table,
              new TableIndex({ name: spec.name, columnNames: [spec.column] }),
            );
          }
        },
        this.logger,
        `createIndex ${spec.name}`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const spec of [...INDEX_SPECS].reverse()) {
      await safeMigrationStep(
        queryRunner,
        async () => {
          const table = await queryRunner.getTable(spec.table);
          const idx = table?.indices.find((i) => i.name === spec.name);
          if (idx) {
            await queryRunner.dropIndex(spec.table, idx);
          }
        },
        this.logger,
        `dropIndex ${spec.name}`,
      );
    }
  }
}
