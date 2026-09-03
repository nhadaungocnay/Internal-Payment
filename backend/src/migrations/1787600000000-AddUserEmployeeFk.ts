import {
  MigrationInterface,
  QueryRunner,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class AddUserEmployeeFk1787600000000 implements MigrationInterface {
  name = 'AddUserEmployeeFk1787600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Data-Agnostic: use TypeORM helpers, not raw CAST
    const table = await queryRunner.getTable('User');
    if (!table) return;

    // Create index if not exists (Data-Agnostic via queryRunner.createIndex)
    const hasIndex = table.indices.some(
      (i) => i.name === 'IDX_User_EmployeeID',
    );
    if (!hasIndex) {
      await queryRunner.createIndex(
        'User',
        new TableIndex({
          name: 'IDX_User_EmployeeID',
          columnNames: ['EmployeeID'],
        }),
      );
    }

    // Create FK if not exists
    const hasFk = table.foreignKeys.some((fk) =>
      fk.columnNames.includes('EmployeeID'),
    );
    if (!hasFk) {
      // Clean orphan before FK is safe, but migration runs FK SET NULL so orphans would block.
      // For cross-DB, use queryRunner.query with ANSI-SQL (no CAST)
      // Nullify orphan EmployeeIDs that don't exist in Employee
      try {
        await queryRunner.query(
          `UPDATE "User" SET "EmployeeID" = NULL WHERE "EmployeeID" IS NOT NULL AND "EmployeeID" NOT IN (SELECT "id" FROM "Employee")`,
        );
      } catch (e) {
        // SQLite may need different quoting; fallback try without quotes
        try {
          await queryRunner.query(
            `UPDATE "User" SET EmployeeID = NULL WHERE EmployeeID IS NOT NULL AND EmployeeID NOT IN (SELECT id FROM Employee)`,
          );
        } catch (_) {}
      }

      await queryRunner.createForeignKey(
        'User',
        new TableForeignKey({
          columnNames: ['EmployeeID'],
          referencedTableName: 'Employee',
          referencedColumnNames: ['id'],
          onDelete: 'SET NULL',
          name: 'FK_User_Employee',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('User');
    if (!table) return;
    const fk = table.foreignKeys.find((fk) => fk.name === 'FK_User_Employee');
    if (fk) await queryRunner.dropForeignKey('User', fk);
    const idx = table.indices.find((i) => i.name === 'IDX_User_EmployeeID');
    if (idx) await queryRunner.dropIndex('User', idx);
  }
}
