import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ConflictException,
} from '@nestjs/common';
import { Observable, from, lastValueFrom } from 'rxjs';
import { DataSource } from 'typeorm';
import { IdempotencyKey } from '../../entities/core/IdempotencyKey.entity';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly TTL = 24 * 60 * 60 * 1000; // 24 hours

  constructor(private dataSource: DataSource) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();

    if (!['POST', 'PUT', 'PATCH'].includes(request.method)) {
      return next.handle();
    }

    const rawKey = request.headers['idempotency-key'];
    if (!rawKey || typeof rawKey !== 'string') {
      return next.handle();
    }

    const userId = request.user?.id || request.user?.userId || 'system';
    const key = `${userId}:${rawKey}`;

    return from(this.handleIdempotency(key, next));
  }

  private async handleIdempotency(key: string, next: CallHandler): Promise<any> {
    const repo = this.dataSource.getRepository(IdempotencyKey);
    const now = Date.now();

    const cached = await repo.findOne({ where: { id: key } });

    if (cached) {
      if (cached.expiresAt > now) {
        if (cached.status === 'PROCESSING') {
          throw new ConflictException(
            'Giao dịch đang được xử lý, vui lòng không gửi trùng lặp.'
          );
        }
        return cached.response;
      } else {
        await repo.delete(key);
      }
    }

    // Set temporary state to mark as processing
    await repo.save({
      id: key,
      status: 'PROCESSING',
      response: null,
      expiresAt: now + this.TTL,
    });

    try {
      // Execute the actual route handler
      const response = await lastValueFrom(next.handle(), { defaultValue: null });
      
      // Update cache with response
      await repo.update(key, {
        status: 'COMPLETED',
        response,
        expiresAt: Date.now() + this.TTL,
      });

      return response;
    } catch (error) {
      // If transaction failed, allow retry by deleting the key from cache
      await repo.delete(key);
      throw error;
    }
  }
}
