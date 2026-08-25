import { DataSource } from 'typeorm';
import { ALL_ENTITIES } from '../src/entities';

export async function createTestDataSource(entities?: any[]): Promise<DataSource> {
  const targetEntities = (entities || ALL_ENTITIES).filter(
    (e: any) => e?.name !== 'PayrollDetail' && e?.name !== 'Payroll',
  );
  const dataSource = new DataSource({
    type: 'better-sqlite3',
    database: ':memory:',
    entities: targetEntities,
    synchronize: true,
  });
  await dataSource.initialize();
  return dataSource;
}
