import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { Logger } from '@nestjs/common';

export class AddVoteSnapshot1787900000008 implements MigrationInterface {
  name = 'AddVoteSnapshot1787900000008';
  private readonly logger = new Logger('AddVoteSnapshot1787900000008');

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Adding vote snapshot columns to Transaction...');
    const table = await queryRunner.getTable('Transaction');
    if (table && !table.findColumnByName('VoterSnapshot')) {
      await queryRunner.addColumn(
        'Transaction',
        new TableColumn({
          name: 'VoterSnapshot',
          type: 'text',
          isNullable: true,
        }),
      );
    }
    if (table && !table.findColumnByName('VoteThresholdSnapshot')) {
      await queryRunner.addColumn(
        'Transaction',
        new TableColumn({
          name: 'VoteThresholdSnapshot',
          type: 'int',
          isNullable: true,
        }),
      );
    }
    this.logger.log('Vote snapshot columns added.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Reverting AddVoteSnapshot...');
    const table = await queryRunner.getTable('Transaction');
    if (table?.findColumnByName('VoteThresholdSnapshot')) {
      await queryRunner.dropColumn('Transaction', 'VoteThresholdSnapshot');
    }
    if (table?.findColumnByName('VoterSnapshot')) {
      await queryRunner.dropColumn('Transaction', 'VoterSnapshot');
    }
  }
}
