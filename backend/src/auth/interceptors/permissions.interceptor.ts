import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import {
  PERMISSIONS_KEY,
  PermissionDefinition,
} from '../decorators/permissions.decorator';

@Injectable()
export class PermissionsInterceptor implements NestInterceptor {
  constructor(private reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const requiredPermissions = this.reflector.getAllAndOverride<
      PermissionDefinition[]
    >(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return next.handle();
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Admin bypass: ADMIN role can access all endpoints without permission check
    if (user.roles?.includes('ADMIN')) {
      return next.handle();
    }

    // Example logic: In a real scenario, you'd check `user.modelAccess` or query DB here
    // For now, we assume user object has a permissions map
    const userPermissions = user.permissions || {}; // { 'Request': ['read', 'create'] }

    const hasPermission = requiredPermissions.every((perm) => {
      const actionsAllowed = userPermissions[perm.model] || [];
      return actionsAllowed.includes(perm.action);
    });

    if (!hasPermission) {
      throw new ForbiddenException(
        'Insufficient permissions for this model/action',
      );
    }

    return next.handle();
  }
}
