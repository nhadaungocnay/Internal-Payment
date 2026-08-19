const { Client } = require('pg');
async function query() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'secretpassword',
    database: 'internal_payment'
  });
  await client.connect();
  const res = await client.query('SELECT id, "TransactionTypeCode" FROM "TransactionType" LIMIT 1');
  console.log(res.rows[0]);
  
  const tree = await client.query('SELECT id FROM "ApprovalTree" LIMIT 1');
  console.log(tree.rows[0]);
  
  const dept = await client.query('SELECT id FROM "Department" LIMIT 1');
  console.log(dept.rows[0]);

  const prod = await client.query('SELECT id FROM "Product" LIMIT 1');
  console.log(prod.rows[0]);
  await client.end();
}
query();
