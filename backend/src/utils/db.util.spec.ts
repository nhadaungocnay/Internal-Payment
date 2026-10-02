import { caseInsensitiveLike, getPessimisticLockOption } from './db.util';

describe('db.util', () => {
  describe('caseInsensitiveLike', () => {
    it('returns ILike for postgres connection type on manager', () => {
      const manager = { connection: { options: { type: 'postgres' } } };
      const op = caseInsensitiveLike('%test%', manager);
      expect(op.type).toBe('ilike');
      expect(op.value).toBe('%test%');
    });

    it('returns ILike for postgres options on dataSource', () => {
      const dataSource = { options: { type: 'postgres' } };
      const op = caseInsensitiveLike('%test%', dataSource);
      expect(op.type).toBe('ilike');
      expect(op.value).toBe('%test%');
    });

    it('returns Like for sqlite/better-sqlite3 connection', () => {
      const manager = { connection: { options: { type: 'better-sqlite3' } } };
      const op = caseInsensitiveLike('%test%', manager);
      expect(op.type).toBe('like');
      expect(op.value).toBe('%test%');
    });

    it('returns Like for mysql connection', () => {
      const manager = { connection: { options: { type: 'mysql' } } };
      const op = caseInsensitiveLike('%test%', manager);
      expect(op.type).toBe('like');
      expect(op.value).toBe('%test%');
    });

    it('returns Like for mssql connection', () => {
      const manager = { connection: { options: { type: 'mssql' } } };
      const op = caseInsensitiveLike('%test%', manager);
      expect(op.type).toBe('like');
      expect(op.value).toBe('%test%');
    });

    it('returns Like fallback when manager/dataSource is undefined', () => {
      const op = caseInsensitiveLike('%test%');
      expect(op.type).toBe('like');
      expect(op.value).toBe('%test%');
    });
  });

  describe('getPessimisticLockOption', () => {
    it('returns lock object for postgres', () => {
      const manager = { connection: { options: { type: 'postgres' } } };
      expect(getPessimisticLockOption(manager)).toEqual({
        lock: { mode: 'pessimistic_write' },
      });
    });

    it('returns empty object for better-sqlite3', () => {
      const manager = { connection: { options: { type: 'better-sqlite3' } } };
      expect(getPessimisticLockOption(manager)).toEqual({});
    });
  });
});
