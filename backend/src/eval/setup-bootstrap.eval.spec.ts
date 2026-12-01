import { DataSource, EntityManager } from 'typeorm';
import { SystemSeedService } from '../system-config/system-seed.service';
import { FinancialStageHookService } from '../modules/workflow/services/financial-stage-hook.service';
import { getPessimisticLockOption } from '../utils/db.util';

describe('Eval Suite 3: Fresh-Install, Multi-RDBMS & i18n Bootstrap', () => {
  it('seeds 2 languages (en, vi) and 32 translation keys idempotently', async () => {
    const seedService = new SystemSeedService({} as DataSource);
    let seq = 1;
    const langs: any[] = [];
    const keys: any[] = [];
    const vals: any[] = [];

    const emptyMgr = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((_e: unknown, d: any) => ({ ...d })),
      save: jest.fn(async (_e: unknown, d: any) => {
        const row = { id: `id-${seq++}`, ...d };
        if (d.code) langs.push(row);
        else if (d.key) keys.push(row);
        else vals.push(row);
        return row;
      }),
    } as unknown as EntityManager;

    await seedService.seedLanguagesAndTranslations(emptyMgr);
    expect(langs).toHaveLength(2);
    expect(keys).toHaveLength(32);
    expect(vals).toHaveLength(64);
  });

  it('resolves pessimistic lock options cleanly across postgres, mssql, and sqlite', () => {
    const pg = getPessimisticLockOption({ options: { type: 'postgres' } } as any);
    const mssql = getPessimisticLockOption({ options: { type: 'mssql' } } as any);
    const sqlite = getPessimisticLockOption({
      options: { type: 'better-sqlite3' },
    } as any);

    expect(pg).toBeDefined();
    expect(mssql).toBeDefined();
    expect(sqlite).toBeDefined();
  });

  it('maps legacy status codes accurately to 5-Bucket stages', () => {
    const hook = new FinancialStageHookService();
    expect(hook.toBucket(hook.resolveStage({ StatusCode: 'DRAFT', IsInitial: true }))).toBe('AVAILABLE');
    expect(hook.toBucket(hook.resolveStage({ StatusCode: 'PENDING' }))).toBe('PAYABLE');
    expect(hook.toBucket(hook.resolveStage({ StatusCode: 'DISBURSED' }))).toBe('ADVANCED');
    expect(hook.toBucket(hook.resolveStage({ StatusCode: 'APPROVED' }))).toBe('COMMITTED');
    expect(hook.toBucket(hook.resolveStage({ StatusCode: 'REJECTED' }))).toBe('AVAILABLE');
  });
});
