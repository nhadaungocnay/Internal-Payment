import { DataSource } from 'typeorm';
import { ALL_ENTITIES } from '../src/entities';

export async function createTestDataSource(entities?: any[]): Promise<DataSource> {
  const dataSource = new DataSource({
    type: 'better-sqlite3',
    database: ':memory:',
    entities: entities || ALL_ENTITIES,
    synchronize: true,
  });
  await dataSource.initialize();
  return dataSource;
}
