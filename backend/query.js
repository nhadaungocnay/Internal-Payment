const { DataSource } = require('typeorm');
const ds = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'postgres',
  password: 'secret',
  database: 'internal_payment_db',
  synchronize: false,
});
ds.initialize().then(async () => {
  const res = await ds.query('SELECT "TransitionName", "PropertiesJSON" FROM "WorkflowStatusTransition" WHERE "PropertiesJSON" IS NOT NULL LIMIT 5');
  console.log(JSON.stringify(res, null, 2));
  process.exit();
});
