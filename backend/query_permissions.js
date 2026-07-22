const { Client } = require('pg');
const client = new Client({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'secretpassword',
  database: 'internal_payment'
});
client.connect().then(async () => {
  try {
    const userRoles = await client.query(`
      SELECT u.id as "userId", u."Username", u."Active", r."RoleCode", r."RoleName" 
      FROM "User" u
      LEFT JOIN "UserRole" ur ON u.id = ur."UserID"
      LEFT JOIN "Role" r ON ur."RoleID" = r.id
    `);
    console.log('=== USERS AND THEIR ROLES ===');
    console.log(userRoles.rows);
  } catch (err) {
    console.error(err);
  } finally {
    client.end();
  }
}).catch(e => { console.error(e); client.end(); });
