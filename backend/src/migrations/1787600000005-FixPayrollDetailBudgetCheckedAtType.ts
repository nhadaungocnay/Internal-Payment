import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

export class FixPayrollDetailBudgetCheckedAtType1787600000005
  implements MigrationInterface
{
  private readonly logger = new Logger(
    FixPayrollDetailBudgetCheckedAtType1787600000005.name,
  );

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log(
      'Up: changing PayrollDetail.BudgetCheckedAt column type to cross-RDBMS datetime',
    );
    const table = await queryRunner.getTable('PayrollDetail');
    const column = table?.findColumnByName('BudgetCheckedAt');
    if (column) {
      await queryRunner.changeColumn(
        'PayrollDetail',
        'BudgetCheckedAt',
        new TableColumn({
          name: 'BudgetCheckedAt',
          type: 'datetime',
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log(
      'Down: reverting PayrollDetail.BudgetCheckedAt column type',
    );
    const isPostgres = queryRunner.connection.options.type === 'postgres';
    const table = await queryRunner.getTable('PayrollDetail');
    const column = table?.findColumnByName('BudgetCheckedAt');
    if (column) {
      await queryRunner.changeColumn(
        'PayrollDetail',
        'BudgetCheckedAt',
        new TableColumn({
          name: 'BudgetCheckedAt',
          type: isPostgres ? 'timestamptz' : 'datetime',
          isNullable: true,
        }),
      );
    }
  }
}
