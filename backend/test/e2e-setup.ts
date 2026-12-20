import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

// ttnb#464 (AUDIT3-01): e2e must run out-of-the-box. Without these the
// app falls back to the MSSQL config and hangs on connection timeouts,
// and the JWT secret assertion throws at import time.
process.env.NODE_ENV = 'test';
process.env.DB_TYPE = process.env.DB_TYPE || 'better-sqlite3';
if (!process.env.DB_DATABASE) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttnb-e2e-'));
  process.env.DB_DATABASE = path.join(dir, 'e2e.sqlite');
}
if (process.env.DB_SYNCHRONIZE === undefined) {
  process.env.DB_SYNCHRONIZE = 'true';
}
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test-secret-for-e2e-always-32plus-chars!';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3001';
if (process.env.ALLOW_SETUP === undefined) {
  process.env.ALLOW_SETUP = 'false';
}
