import { MigrationInterface, QueryRunner } from 'typeorm';
import { Logger } from '@nestjs/common';

export class BackfillPaymentBehavior1787600000003 implements MigrationInterface {
  name = 'BackfillPaymentBehavior1787600000003';
  private readonly logger = new Logger('BackfillPaymentBehavior1787600000003');

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log(
      'Backfilling PaymentBehavior and AllowAdvanceClearing on TransactionType...',
    );

    // 1. Backfill PAY_CONTRACT_REQUEST
    await queryRunner.query(`
      UPDATE "TransactionType"
      SET "PaymentBehavior" = 'CONTRACT_FROM_REQUEST'
      WHERE "TransactionTypeCode" = 'PAY_CONTRACT_REQUEST' AND "PaymentBehavior" IS NULL
    `);

    const trueLit =
      queryRunner.connection.options.type === 'mssql' ? '1' : 'true';

    // 2. Backfill PAY_PURCHASE_DIRECT
    await queryRunner.query(`
      UPDATE "TransactionType"
      SET "PaymentBehavior" = 'ONE_OFF_PURCHASE', "AllowAdvanceClearing" = ${trueLit}
      WHERE "TransactionTypeCode" = 'PAY_PURCHASE_DIRECT' AND "PaymentBehavior" IS NULL
    `);

    // 3. Backfill PAY_EXPENSE_DIRECT
    await queryRunner.query(`
      UPDATE "TransactionType"
      SET "PaymentBehavior" = 'DIRECT_EXPENSE', "AllowAdvanceClearing" = ${trueLit}
      WHERE "TransactionTypeCode" = 'PAY_EXPENSE_DIRECT' AND "PaymentBehavior" IS NULL
    `);

    // 4. Backfill PAY_CONTRACT_DIRECT
    await queryRunner.query(`
      UPDATE "TransactionType"
      SET "PaymentBehavior" = 'CONTRACT_DIRECT'
      WHERE "TransactionTypeCode" = 'PAY_CONTRACT_DIRECT' AND "PaymentBehavior" IS NULL
    `);

    // 5. Correct any accidental 'PaymentRequest' TargetEntity to 'Payment'
    await queryRunner.query(`
      UPDATE "TransactionType"
      SET "TargetEntity" = 'Payment'
      WHERE "TargetEntity" = 'PaymentRequest'
    `);

    this.logger.log('PaymentBehavior backfill completed.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Reversible if needed
    this.logger.log('Reverting BackfillPaymentBehavior...');
  }
}
