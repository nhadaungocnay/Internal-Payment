import { Brackets, SelectQueryBuilder } from 'typeorm';
import { TransactionWatcher } from '../entities/transaction/TransactionWatcher.entity';

/**
 * Apply business RLS dual-track: tx.CreatedBy = :uid OR ownerColumn = :eid OR EXISTS watcher
 * Bypass if roles include ADMIN/CFO/ACCOUNTANT
 * Cross-RDBMS: uses Brackets + EXISTS subQuery, no CAST
 */
export function applyBusinessRls(
  qb: SelectQueryBuilder<any>,
  user: any,
  opts: { txAlias?: string; ownerColumn?: string; ownerAlias?: string },
): void {
  const roles: string[] = user?.roles || user?.Roles || [];
  const canSeeAll = roles.some((r: string) =>
    ['ADMIN', 'CFO', 'ACCOUNTANT'].includes(String(r).toUpperCase()),
  );
  if (canSeeAll) return;

  const userId = user?.id || user?.userId;
  const employeeId = user?.employeeId || user?.EmployeeID;
  if (!userId) return;

  const txAlias = opts.txAlias || 'tx';
  const ownerColumn = opts.ownerColumn;
  const ownerAlias = opts.ownerAlias || 'req';

  // Build watcher EXISTS subquery using query builder subQuery
  const watcherExists = `EXISTS (SELECT 1 FROM "TransactionWatcher" "w" WHERE "w"."TransactionID" = "${txAlias}"."id" AND "w"."UserID" = :uid)`;

  qb.andWhere(
    new Brackets((b) => {
      b.where(`${txAlias}.CreatedBy = :uid`, { uid: userId });
      if (employeeId && ownerColumn) {
        b.orWhere(`${ownerAlias}.${ownerColumn} = :eid`, { eid: employeeId });
      }
      b.orWhere(watcherExists, { uid: userId });
    }),
  );
}
