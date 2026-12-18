import {
  setSqlServerLockTimeout,
  withSqlServerDeadlockRetry,
} from './db.util';

describe('SQL Server lock helpers (ttnb#399)', () => {
  it('sets LOCK_TIMEOUT only on mssql (no-op on sqlite)', async () => {
    const sqliteManager: any = {
      connection: { options: { type: 'better-sqlite3' } },
      query: jest.fn().mockResolvedValue(undefined),
    };
    await setSqlServerLockTimeout(sqliteManager);
    expect(sqliteManager.query).not.toHaveBeenCalled();

    const mssqlManager: any = {
      connection: { options: { type: 'mssql' } },
      query: jest.fn().mockResolvedValue(undefined),
    };
    await setSqlServerLockTimeout(mssqlManager, 2000);
    expect(mssqlManager.query).toHaveBeenCalledWith('SET LOCK_TIMEOUT 2000');
  });

  it('retries on deadlock error 1205 then succeeds', async () => {
    const fn = jest
      .fn()
      .mockRejectedValueOnce({ number: 1205, message: 'deadlock victim' })
      .mockResolvedValueOnce('ok');
    await expect(withSqlServerDeadlockRetry(fn)).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('does not retry non-deadlock errors', async () => {
    const fn = jest.fn().mockRejectedValue(new Error('boom'));
    await expect(withSqlServerDeadlockRetry(fn)).rejects.toThrow('boom');
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
