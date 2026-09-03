import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { SystemConfig } from '../../entities/core/SystemConfig.entity';

@Injectable()
export class EmployeeRequiredGuard implements CanActivate {
  private readonly logger = new Logger(EmployeeRequiredGuard.name);
  constructor(private readonly dataSource: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) return true;

    // whitelist read from SystemConfig with fallback
    let whitelist = 'ADMIN,SYSTEM';
    try {
      const cfg = await this.dataSource.getRepository(SystemConfig).findOne({
        where: { ConfigKey: 'EMPLOYEE_REQUIRED_WHITELIST' },
      });
      if (cfg?.ConfigValue) whitelist = cfg.ConfigValue;
    } catch {}
    const allowed = whitelist
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const isWhitelisted = (user.roles || []).some((r: string) =>
      allowed.includes(r),
    );
    if (isWhitelisted) return true;

    const method = request.method;
    const isWrite = ['POST', 'PUT', 'PATCH'].includes(method);
    // allow read for CFO with EMPLOYEE_REQUIRED_WHITELIST_READ but write still blocked - handled by not bypassing write
    if (isWrite && !user.employeeId) {
      throw new ForbiddenException({
        code: 'EMPLOYEE_REQUIRED_ON_WRITE',
        message: 'Tài khoản chưa được gán nhân viên, vui lòng liên hệ HR',
        contactHR: true,
      });
    }
    return true;
  }
}
