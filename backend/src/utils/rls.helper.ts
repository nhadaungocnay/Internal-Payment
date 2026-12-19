import { Brackets, EntityManager, SelectQueryBuilder } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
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


const PRIVILEGED_ROLES = ['ADMIN', 'CFO', 'ACCOUNTANT'];

/**
 * ttnb#419: object-level visibility gate for detail/history reads.
 * Privileged roles pass; otherwise the user must be the creator, a named
 * employee on the document (requester/buyer/accountant), or a watcher.
 * Throws NotFound (not Forbidden) so existence does not leak.
 */
export async function assertTransactionVisible(
  manager: EntityManager,
  target: {
    transactionId: string;
    createdBy?: string | null;
    employeeIds?: Array<string | null | undefined>;
  },
  user: any,
): Promise<void> {
  if (!user) return;
  const roles: string[] = (user.roles || user.Roles || []).map((r: any) =>
    String(typeof r === 'string' ? r : r?.RoleCode || r?.code || '').toUpperCase(),
  );
  if (roles.some((r) => PRIVILEGED_ROLES.includes(r))) return;

  const userId = user.id || user.userId;
  const employeeId = user.employeeId || user.EmployeeID;
  if (target.createdBy && userId && target.createdBy === userId) return;
  if (employeeId && (target.employeeIds || []).includes(employeeId)) return;

  if (userId && target.transactionId) {
    const watcher = await manager.findOne(TransactionWatcher, {
      where: { TransactionID: target.transactionId, UserID: userId } as any,
    });
    if (watcher) return;
  }

  throw new NotFoundException('Không tìm thấy tài nguyên');
}
