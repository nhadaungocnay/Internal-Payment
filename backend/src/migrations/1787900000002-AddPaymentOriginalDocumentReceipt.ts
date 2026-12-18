import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

export class AddPaymentOriginalDocumentReceipt1787900000002 implements MigrationInterface {
  name = 'AddPaymentOriginalDocumentReceipt1787900000002';
  private readonly logger = new Logger(
    'AddPaymentOriginalDocumentReceipt1787900000002',
  );

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Adding original-document receipt columns to Payment...');
    const table = await queryRunner.getTable('Payment');
    if (table && !table.findColumnByName('OriginalDocumentReceivedAt')) {
      await queryRunner.addColumn(
        'Payment',
        new TableColumn({
          name: 'OriginalDocumentReceivedAt',
          type: 'datetime',
          isNullable: true,
        }),
      );
    }
    if (table && !table.findColumnByName('OriginalDocumentReceivedBy')) {
      await queryRunner.addColumn(
        'Payment',
        new TableColumn({
          name: 'OriginalDocumentReceivedBy',
          type: 'varchar', length: '255',
          isNullable: true,
        }),
      );
    }
    this.logger.log('Original-document receipt columns added.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Reverting AddPaymentOriginalDocumentReceipt...');
    const table = await queryRunner.getTable('Payment');
    if (table?.findColumnByName('OriginalDocumentReceivedBy')) {
      await queryRunner.dropColumn('Payment', 'OriginalDocumentReceivedBy');
    }
    if (table?.findColumnByName('OriginalDocumentReceivedAt')) {
      await queryRunner.dropColumn('Payment', 'OriginalDocumentReceivedAt');
    }
  }
}
