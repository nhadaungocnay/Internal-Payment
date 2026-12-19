import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';
import { Logger } from '@nestjs/common';

export class CreateRefreshTokenTable1787900000009 implements MigrationInterface {
  name = 'CreateRefreshTokenTable1787900000009';
  private readonly logger = new Logger('CreateRefreshTokenTable1787900000009');

  public async up(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Creating RefreshToken table...');
    const exists = await queryRunner.hasTable('RefreshToken');
    if (!exists) {
      const isMssql = queryRunner.connection.options.type === 'mssql';
      await queryRunner.createTable(
        new Table({
          name: 'RefreshToken',
          columns: [
            {
              name: 'id',
              type: 'varchar',
              length: '255',
              isPrimary: true,
              isNullable: false,
              default: isMssql ? 'NEWID()' : undefined,
            },
            { name: 'UserID', type: 'varchar', length: '255', isNullable: false },
            {
              name: 'TokenHash',
              type: 'varchar',
              length: '255',
              isUnique: true,
              isNullable: false,
            },
            { name: 'ExpiresAt', type: 'datetime', isNullable: false },
            { name: 'RevokedAt', type: 'datetime', isNullable: true },
            { name: 'ReplacedByID', type: 'varchar', length: '255', isNullable: true },
            {
              name: 'CreatedAt',
              type: 'datetime',
              default: isMssql ? 'GETUTCDATE()' : "(datetime('now'))",
              isNullable: false,
            },
          ],
        }),
        true,
      );
      await queryRunner.createIndex(
        'RefreshToken',
        new TableIndex({
          name: 'IDX_RefreshToken_UserID',
          columnNames: ['UserID'],
        }),
      );
    }
    this.logger.log('RefreshToken table ready.');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    this.logger.log('Reverting CreateRefreshTokenTable...');
    await queryRunner.dropTable('RefreshToken', true);
  }
}
