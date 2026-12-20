import { v4 as uuidv4 } from 'uuid';
import { TableColumn } from 'typeorm';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { DropSemanticStageDefault1787900000014 } from '../../../migrations/1787900000014-DropSemanticStageDefault';
import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';

describe('DropSemanticStageDefault migration (ttnb#471)', () => {
  it('drops the legacy IN_REVIEW default so inserts get NULL', async () => {
    const dataSource = await createTestDataSource();
    try {
      await dataSource.query('PRAGMA foreign_keys = OFF');
      const qr = dataSource.createQueryRunner();
      // Simulate the legacy schema: column WITH default 'IN_REVIEW'.
      await qr.changeColumn(
        'WorkflowStatus',
        'SemanticStage',
        new TableColumn({
          name: 'SemanticStage',
          type: 'varchar',
          length: '32',
          isNullable: true,
          default: "'IN_REVIEW'",
        }),
      );
      const repo = dataSource.getRepository(WorkflowStatus);
      // Raw SQL insert omits SemanticStage entirely, so the DB default
      // (or its absence) decides the value — ORM saves may send NULL
      // explicitly and would mask the schema default.
      const insertOne = async () => {
        const id = uuidv4();
        await dataSource.query(
          `INSERT INTO "WorkflowStatus" ("id", "WorkflowID", "StatusID", "StatusCode", "StatusName")
           VALUES (?, ?, ?, 'IN_PROGRESS', 'x')`,
          [id, uuidv4(), uuidv4()],
        );
        return repo.findOneBy({ id });
      };

      expect((await insertOne())?.SemanticStage).toBe('IN_REVIEW');

      await new DropSemanticStageDefault1787900000014().up(
        dataSource.createQueryRunner(),
      );

      expect((await insertOne())?.SemanticStage).toBeFalsy();
    } finally {
      await dataSource.destroy();
    }
  });
});
