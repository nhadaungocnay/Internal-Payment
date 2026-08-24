// Detect employee mismatch - run: node scripts/detect-employee-mismatch.js
// Lists Users null EmployeeID, dirty RequesterIDs, counts
const path = require('path');
async function run() {
  try {
    // try better-sqlite3 for dev.sqlite, else use DataSource if available
    let rows = [];
    try {
      const Database = require('better-sqlite3');
      const dbPath = path.join(__dirname, '..', 'database.sqlite');
      const db = new Database(dbPath, { readonly: true });
      console.log('Users null EmployeeID:');
      const nullUsers = db.prepare('SELECT id, Username, EmployeeID FROM "User" WHERE EmployeeID IS NULL').all();
      console.log(nullUsers);
      console.log('Requests dirty (RequesterID not in Employee):');
      const dirty = db.prepare('SELECT r.id, r.RequesterID FROM "Request" r LEFT JOIN "Employee" e ON e.id = r.RequesterID WHERE r.RequesterID IS NOT NULL AND e.id IS NULL').all();
      console.log(dirty);
      console.log('Advance dirty:');
      const advDirty = db.prepare('SELECT id, RequesterID FROM "Advance" WHERE RequesterID IS NOT NULL AND RequesterID NOT IN (SELECT id FROM Employee)').all();
      console.log(advDirty);
      console.log('Counts:', { nullUsers: nullUsers.length, dirtyRequests: dirty.length, dirtyAdvances: advDirty.length });
      console.log('Fix SQL: UPDATE Request SET RequesterID = u.EmployeeID FROM User u WHERE Request.RequesterID = u.id AND u.EmployeeID IS NOT NULL');
      db.close();
    } catch (e) {
      console.log('better-sqlite3 not available or DB not found, try TypeORM fallback:', e.message);
      console.log('Users null EmployeeID: SELECT id,Username,EmployeeID FROM "User" WHERE EmployeeID IS NULL');
      console.log('Dirty: SELECT r.id,r.RequesterID FROM "Request" r LEFT JOIN "Employee" e ON e.id=r.RequesterID WHERE r.RequesterID IS NOT NULL AND e.id IS NULL');
      console.log('Usage counts: SELECT count(*) FROM "Request" WHERE RequesterID IS NOT NULL');
    }
  } catch (e) {
    console.error(e);
  }
}
run();
