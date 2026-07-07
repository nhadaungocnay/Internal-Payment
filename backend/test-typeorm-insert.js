const { DataSource } = require('typeorm');
const sqlite = require('sqlite3');
async function test() {
  const ds = new DataSource({ type: 'sqlite', database: ':memory:' });
  await ds.initialize();
  await ds.query(`CREATE TABLE "User" (id TEXT, name TEXT, active BOOLEAN, createdAt DATETIME)`);
  
  await ds.manager.insert('User', [
    { id: '1', name: 'John', active: true, createdAt: () => 'CURRENT_TIMESTAMP' }
  ]);
  
  const users = await ds.query(`SELECT * FROM "User"`);
  console.log(users);
  process.exit(0);
}
test();
