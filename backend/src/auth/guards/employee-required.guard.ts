import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { OnEvent } from '@nestjs/event-emitter';
import { SystemConfig } from '../../entities/core/SystemConfig.entity';

@Injectable()
export class EmployeeRequiredGuard implements CanActivate {
  private readonly logger = new Logger(EmployeeRequiredGuard.name);
  private whitelistCache: { value: string; expiresAt: number } | null = null;
  private readonly CACHE_TTL_MS = 30000; // 30s TTL

  constructor(private readonly dataSource: DataSource) {}

  @OnEvent('system-config.updated', { async: false })
  handleConfigUpdated(payload: { key: string }) {
    if (payload?.key === 'EMPLOYEE_REQUIRED_WHITELIST') {
      this.whitelistCache = null;
      this.logger.log(
        'EMPLOYEE_REQUIRED_WHITELIST cache invalidated via EventEmitter',
      );
    }
  }

  private async getCachedWhitelist(): Promise<string> {
    const now = Date.now();
    if (this.whitelistCache && this.whitelistCache.expiresAt > now) {
      return this.whitelistCache.value;
    }

    let whitelist = 'ADMIN,SYSTEM';
    try {
      const cfg = await this.dataSource.getRepository(SystemConfig).findOne({
        where: { ConfigKey: 'EMPLOYEE_REQUIRED_WHITELIST' },
      });
      if (cfg?.ConfigValue) whitelist = cfg.ConfigValue;
    } catch {}

    this.whitelistCache = {
      value: whitelist,
      expiresAt: now + this.CACHE_TTL_MS,
    };
    return whitelist;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) return true;

    // whitelist read from SystemConfig with 30s TTL cache
    const whitelist = await this.getCachedWhitelist();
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
