const { Client } = require('pg');

async function run() {
  const client = new Client({
    connectionString: 'postgresql://postgres:postgres@localhost:5432/internal_payment'
  });
  await client.connect();
  const res = await client.query('SELECT "BuyerID" FROM "Request" WHERE "TransactionNodeID" = $1', ['3dd7ac4d-f074-474a-8e33-cc8f00558a57']);
  console.log('BuyerID from DB:', res.rows[0].BuyerID);
  
  await client.end();
}
run();
