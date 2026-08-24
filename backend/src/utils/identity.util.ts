import { EntityManager } from 'typeorm';
import { User } from '../entities/core/User.entity';
import { Employee } from '../entities/master-data/Employee.entity';

/**
 * Resolve UserID from EmployeeID via User.EmployeeID bridge.
 * Returns null if employeeId is falsy or no linked User exists.
 */
export async function resolveUserIdByEmployeeId(
  employeeId: string,
  manager: EntityManager,
): Promise<string | null> {
  if (!employeeId) return null;
  const user = await manager.findOne(User, {
    where: { EmployeeID: employeeId } as any,
  });
  return (user as any)?.id ?? null;
}

/**
 * Resolve EmployeeID from UserID via User.EmployeeID.
 * Returns null if userId is falsy or user has no EmployeeID.
 */
export async function resolveEmployeeIdByUserId(
  userId: string,
  manager: EntityManager,
): Promise<string | null> {
  if (!userId) return null;
  const user = await manager.findOne(User, {
    where: { id: userId } as any,
  });
  return (user as any)?.EmployeeID ?? null;
}

/**
 * Resolve EmployeeName from EmployeeID.
 * withDeleted=true by default so soft-deleted employees still return name (audit/history).
 */
export async function resolveEmployeeName(
  employeeId: string,
  manager: EntityManager,
  withDeleted = true,
): Promise<string | null> {
  if (!employeeId) return null;
  const emp = await manager.findOne(Employee, {
    where: { id: employeeId } as any,
    withDeleted: withDeleted as any,
  } as any);
  return (emp as any)?.EmployeeName ?? null;
}

/**
 * Check if user is the business owner of a record (pure in-memory, no DB).
 * Used for isOwner checks after TASK-280 fix (no cross-space userId compare).
 */
export function isOwnerBusiness(
  user: { employeeId?: string | null },
  ownerEmployeeId: string,
): boolean {
  return !!user?.employeeId && user.employeeId === ownerEmployeeId;
}
