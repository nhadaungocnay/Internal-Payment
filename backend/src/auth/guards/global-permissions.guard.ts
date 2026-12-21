import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../../users/users.service';
import { PUBLIC_CONFIG_KEYS } from '../../system-config/constants';

export function mapRequestPathToMenuPath(path: string): string | null {
  let cleanPath = path.split('?')[0].replace(/\/$/, '');
  if (cleanPath.startsWith('/v1')) {
    cleanPath = cleanPath.substring(3);
  }
  if (!cleanPath.startsWith('/')) {
    cleanPath = '/' + cleanPath;
  }

  // Prioritized matching (most specific routes first)

  // 1. Transaction Module
  if (cleanPath.startsWith('/transaction-types/categories'))
    return '/transaction/categories';
  if (cleanPath.startsWith('/transaction-types')) return '/transaction/types';
  if (cleanPath.startsWith('/transactions')) return '/transaction/list';

  // 2. Org Module
  if (cleanPath.startsWith('/org/employee')) return '/org/employee';
  if (cleanPath.startsWith('/org/department')) return '/org/department';
  if (cleanPath.startsWith('/org/position')) return '/org/position';

  // 3. Expense Module
  if (cleanPath.startsWith('/expense/categories')) return '/expense/categories';
  if (cleanPath.startsWith('/expense/subcategories'))
    return '/expense/subcategories';
  if (cleanPath.startsWith('/expense/items')) return '/expense/items';

  // 4. Product Module
  if (cleanPath.startsWith('/product/categories')) return '/product/categories';
  if (cleanPath.startsWith('/product/subcategories'))
    return '/product/subcategories';
  if (cleanPath.startsWith('/product/product-units'))
    return '/product/product-units';
  if (cleanPath.startsWith('/product/units')) return '/product/units';
  if (cleanPath.startsWith('/product/items')) return '/product/items';

  // 5. Budget Module
  if (cleanPath.startsWith('/budgets/transfers')) return '/budget/transfers';
  if (cleanPath.startsWith('/budgets/changes')) return '/budget/changes';
  if (cleanPath.startsWith('/budgets/owners')) return '/budget/owners';
  if (cleanPath.startsWith('/budgets/approval-trees'))
    return '/budget/approval-tree';
  if (cleanPath.startsWith('/budgets/allocations')) return '/budget/allocation';
  if (cleanPath.startsWith('/budgets/transactions'))
    return '/budget/transactions';
  if (cleanPath.startsWith('/budgets/master/periods')) return '/budget/period';
  if (cleanPath.startsWith('/budgets/periods')) return '/budget/period';
  if (cleanPath.startsWith('/budgets')) return '/budget/list';

  // 6. Request Module
  if (cleanPath.startsWith('/requests')) return '/request';

  // 7. Advance Payment & Payroll
  if (cleanPath.startsWith('/advance-refund')) return '/advance-refund';
  if (cleanPath.startsWith('/advance/payment')) return '/advance/payment';
  if (cleanPath.startsWith('/advance')) return '/advance/advance';
  if (cleanPath.startsWith('/payments')) return '/advance/payment';
  if (cleanPath.startsWith('/payroll')) return '/payroll';
  if (cleanPath.startsWith('/budget-department')) return '/budget/departments';
  if (cleanPath.startsWith('/budget-transactions'))
    return '/budget/transactions';
  if (cleanPath.startsWith('/approval')) return '/approval/tree';
  if (cleanPath.startsWith('/excel')) return '/admin/system-config';

  // 8. Admin Configs
  if (cleanPath.startsWith('/system-config/test-data'))
    return '/admin/test-data';
  if (cleanPath === '/system-config/public') return null;
  const sysConfigMatch = cleanPath.match(/^\/system-config\/([A-Za-z0-9_]+)$/);
  if (
    sysConfigMatch &&
    (PUBLIC_CONFIG_KEYS as readonly string[]).includes(sysConfigMatch[1])
  ) {
    return null; // Publicly readable config key
  }
  if (cleanPath.startsWith('/system-config')) return '/admin/system-config';
  if (cleanPath.startsWith('/users')) return '/admin/users';
  if (cleanPath.startsWith('/roles')) return '/admin/roles';
  if (cleanPath === '/menus/my-menus') return null; // Allow fetching own menu configuration
  if (cleanPath.startsWith('/menus')) return '/admin/menus';

  // 9. Workflow Engine
  if (cleanPath.startsWith('/workflows-crud/categories'))
    return '/workflow/status';
  if (cleanPath.startsWith('/workflows-crud')) return '/workflow/list';
  if (cleanPath.startsWith('/workflows')) return '/workflow/list';

  return null;
}

@Injectable()
export class GlobalPermissionsGuard implements CanActivate {
  private readonly logger = new Logger(GlobalPermissionsGuard.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Skip public or setup paths. Controllers are also mounted under
    // /v1, so normalize that prefix before matching bypass paths.
    const bypassPath = request.path.startsWith('/v1/')
      ? request.path.substring(3)
      : request.path;
    if (
      bypassPath === '/health' ||
      bypassPath.startsWith('/system-setup') ||
      bypassPath.startsWith('/auth/login') ||
      bypassPath.startsWith('/auth/refresh') ||
      bypassPath.startsWith('/auth/logout') ||
      bypassPath === '/system-config/public' ||
      bypassPath.startsWith('/translations')
    ) {
      return true;
    }

    let user = request.user;
    if (!user) {
      const authHeader = request.headers.authorization;
      // ttnb#479 follow-up: browsers authenticate via the httpOnly
      // access cookie; Bearer still supported for API clients.
      const token =
        (authHeader && authHeader.startsWith('Bearer ')
          ? authHeader.substring(7)
          : null) ||
        request.cookies?.access_token ||
        null;
      if (token) {
        try {
          const secret = process.env.JWT_SECRET;
          const payload = this.jwtService.verify(token, { secret });
          const dbUser = await this.usersService.findById(payload.sub);
          if (dbUser && dbUser.Active) {
            const roles = await this.usersService.getUserRoles(payload.sub);
            const permissions = await this.usersService.getUserPermissions(
              payload.sub,
            );
            user = {
              id: payload.sub,
              userId: payload.sub,
              username: payload.username,
              employeeId: dbUser.EmployeeID,
              roles,
              permissions,
            };
            request.user = user;
          }
        } catch (e: any) {
          this.logger.warn(
            `JWT verification failed: ${e?.message || 'Invalid or expired token'}`,
          );
          // Token invalid or expired
        }
      }
    }

    if (!user) {
      throw new UnauthorizedException('User not authenticated');
    }

    const menuPath = mapRequestPathToMenuPath(request.path);
    if (!menuPath) {
      let cleanPath = (request.path || '').split('?')[0].replace(/\/$/, '');
      if (cleanPath.startsWith('/v1')) {
        cleanPath = cleanPath.substring(3);
      }
      if (!cleanPath.startsWith('/')) {
        cleanPath = '/' + cleanPath;
      }
      const allowedSharedPrefixes = [
        '/auth/me',
        '/notifications',
        '/workspace',
        '/search',
        '/comments',
        '/attachments',
        '/files',
        '/transaction-audit',
        '/menus/my-menus',
        '/system-config/public',
        '/translations',
        '/health',
        '/system-setup',
      ];
      const isPublicSysConfig =
        /^\/system-config\/([A-Za-z0-9_]+)$/.test(cleanPath) &&
        (PUBLIC_CONFIG_KEYS as readonly string[]).includes(
          cleanPath.split('/').pop() || '',
        );
      if (
        isPublicSysConfig ||
        allowedSharedPrefixes.some((p) => cleanPath.startsWith(p))
      ) {
        return true;
      }
      throw new ForbiddenException(
        `Access denied: unmapped route ${request.path}`,
      );
    }

    // Admin override: if role is ADMIN and no explicit permission config, allow
    const hasConfig =
      user.permissions &&
      Object.prototype.hasOwnProperty.call(user.permissions, menuPath);
    if (user.roles?.includes('ADMIN') && !hasConfig) {
      return true;
    }

    const method = request.method;
    let action: 'read' | 'create' | 'update' | 'delete' = 'read';
    if (request.path && request.path.endsWith('/bulk-delete'))
      action = 'delete';
    else if (
      method === 'POST' &&
      ['/submit', '/transition', '/receive-original', '/salary-deductions/run'].some(
        (s) => (request.path || '').includes(s),
      )
    )
      // ttnb#419: action-style POSTs mutate existing documents, so they
      // require update permission, not create.
      action = 'update';
    else if (method === 'POST') action = 'create';
    else if (method === 'PUT' || method === 'PATCH') action = 'update';
    else if (method === 'DELETE') action = 'delete';

    const userPermissions = user.permissions?.[menuPath] || [];
    const hasPermission = userPermissions.includes(action);

    if (!hasPermission) {
      throw new ForbiddenException(
        `Insufficient permissions: ${action} on ${menuPath}`,
      );
    }

    return true;
  }
}
