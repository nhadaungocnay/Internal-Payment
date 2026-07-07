const { Client } = require('pg');
const client = new Client({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'secretpassword',
  database: 'internal_payment'
});
client.connect().then(async () => {
  await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  console.log("Database schema dropped and recreated successfully.");
  client.end();
}).catch(e => { console.error(e); client.end(); });
