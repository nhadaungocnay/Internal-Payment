import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

// ttnb#505: CONTRACT_DIRECT installments may exceed the contract
// remaining (warn + record per BRD 04.3.4, never block). The excess
// is accumulated on the profile so it stays visible for đối soát.
export class AddPaymentProfileOverageAmount1787900000019
  implements MigrationInterface
{
  name = 'AddPaymentProfileOverageAmount1787900000019';
  private readonly logger = new Logger(
    'AddPaymentProfileOverageAmount1787900000019',
  );

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('PaymentProfile');
    if (table && !table.findColumnByName('OverageAmount')) {
      await queryRunner.addColumn(
        'PaymentProfile',
        new TableColumn({
          name: 'OverageAmount',
          type: 'decimal',
          precision: 18,
          scale: 2,
          default: 0,
        }),
      );
      this.logger.log('PaymentProfile.OverageAmount added.');
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('PaymentProfile');
    if (table?.findColumnByName('OverageAmount')) {
      await queryRunner.dropColumn('PaymentProfile', 'OverageAmount');
    }
  }
}
