const { Client } = require('pg');
const client = new Client({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'secretpassword',
  database: 'internal_payment'
});
client.connect().then(async () => {
  const res1 = await client.query('SELECT COUNT(*) FROM "BudgetPeriod"');
  console.log("BudgetPeriod Count:", res1.rows[0].count);
  const res2 = await client.query('SELECT COUNT(*) FROM "BudgetOwner"');
  console.log("BudgetOwner Count:", res2.rows[0].count);
  const res3 = await client.query('SELECT * FROM "BudgetPeriod" LIMIT 1');
  console.log("BudgetPeriod Sample:", res3.rows);
  const res4 = await client.query('SELECT * FROM "BudgetOwner" LIMIT 1');
  console.log("BudgetOwner Sample:", res4.rows);
  client.end();
}).catch(e => { console.error(e); client.end(); });
