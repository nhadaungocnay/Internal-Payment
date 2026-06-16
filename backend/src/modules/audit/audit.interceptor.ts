import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../../entities/core/AuditLog.entity';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    @InjectRepository(AuditLog) private auditRepo: Repository<AuditLog>
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;

    return next.handle().pipe(
      tap(() => {
        if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
          // Fire and forget audit logging
          const log = this.auditRepo.create({
            actionType: method,
            tableName: request.route.path,
            ipAddress: request.ip,
            userId: request.user?.id || null,
            newValues: JSON.stringify(request.body)
          });
          this.auditRepo.save(log).catch(err => console.error('Audit Log Failed:', err));
        }
      }),
    );
  }
}
