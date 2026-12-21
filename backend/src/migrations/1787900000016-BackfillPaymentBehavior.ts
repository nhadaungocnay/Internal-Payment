import { MigrationInterface, QueryRunner } from 'typeorm';
import { Logger } from '@nestjs/common';
import { TransactionType } from '../entities/transaction/TransactionType.entity';
import { Payment } from '../entities/payment/Payment.entity';
import { Transaction } from '../entities/transaction/Transaction.entity';

// ttnb#486 (AUDIT4-06): runtime branching must come from
// TransactionType.PaymentBehavior only. Backfill missing behaviors from
// the PaymentType values already stored on that type's payments;
// fall back to DIRECT_EXPENSE (the previous runtime default) when a
// type has no payments or conflicting stored values.
export class BackfillPaymentBehavior1787900000016
  implements MigrationInterface
{
  name = 'BackfillPaymentBehavior1787900000016';
  private readonly logger = new Logger('BackfillPaymentBehavior1787900000016');

  public async up(queryRunner: QueryRunner): Promise<void> {
    const manager = queryRunner.manager;
    if (!(await queryRunner.hasTable('TransactionType'))) return;
    const hasBehavior = await queryRunner.hasColumn(
      'TransactionType',
      'PaymentBehavior',
    );
    if (!hasBehavior) return;

    const types = await manager.getRepository(TransactionType).find({
      where: { TargetEntity: 'Payment' },
    });
    let updated = 0;
    for (const txType of types) {
      if (txType.PaymentBehavior) continue;
      let behavior = 'DIRECT_EXPENSE';
      if (
        (await queryRunner.hasTable('Payment')) &&
        (await queryRunner.hasTable('Transaction'))
      ) {
        const rows = await manager
          .getRepository(Payment)
          .createQueryBuilder('p')
          .innerJoin(Transaction, 't', 't.id = p.TransactionNodeID')
          .select('DISTINCT p.PaymentType', 'paymentType')
          .where('t.TransactionTypeID = :typeId', { typeId: txType.id })
          .getRawMany();
        const values = Array.from(
          new Set(
            rows
              .map((r: any) => String(r.paymentType || '').trim())
              .filter(Boolean),
          ),
        );
        if (values.length === 1) behavior = values[0];
      }
      await manager.update(TransactionType, { id: txType.id }, {
        PaymentBehavior: behavior,
      } as any);
      updated++;
    }
    this.logger.log(
      `Backfilled PaymentBehavior on ${updated} payment transaction type(s).`,
    );
  }

  public async down(): Promise<void> {
    this.logger.warn(
      'BackfillPaymentBehavior down: no-op (data enrichment).',
    );
  }
}
