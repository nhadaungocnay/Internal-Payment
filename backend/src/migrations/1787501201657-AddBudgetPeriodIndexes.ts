import { MigrationInterface, QueryRunner, TableIndex } from 'typeorm';
import { safeMigrationStep } from '../utils/migration-dialect.util';

export class AddBudgetPeriodIndexes1787501201657 implements MigrationInterface {
  name = 'AddBudgetPeriodIndexes1787501201657';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const specs = [
      { name: 'IDX_f538d1f11c2217e9253cd905bf', columns: ['PeriodID'] },
      { name: 'IDX_dde9718a844b1b9a48cf96ba96', columns: ['BudgetID'] },
      {
        name: 'IDX_136e2abfb65bf9a468522d8e12',
        columns: ['BudgetID', 'PeriodID'],
      },
    ];
    for (const spec of specs) {
      await safeMigrationStep(queryRunner, async () => {
        const table = await queryRunner.getTable('BudgetPeriod');
        if (!table) return;
        if (!table.indices.some((i) => i.name === spec.name)) {
          await queryRunner.createIndex(
            'BudgetPeriod',
            new TableIndex({ name: spec.name, columnNames: spec.columns }),
          );
        }
      });
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_136e2abfb65bf9a468522d8e12"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_dde9718a844b1b9a48cf96ba96"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_f538d1f11c2217e9253cd905bf"`,
    );
  }
}
