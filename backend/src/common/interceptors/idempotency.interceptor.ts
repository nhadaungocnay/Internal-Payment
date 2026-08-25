import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ConflictException,
} from '@nestjs/common';
import { Observable, from, lastValueFrom } from 'rxjs';
import { DataSource, QueryFailedError } from 'typeorm';
import { IdempotencyKey } from '../../entities/core/IdempotencyKey.entity';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly TTL = 24 * 60 * 60 * 1000; // 24 hours

  constructor(private dataSource: DataSource) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();

    if (!['POST'].includes(request.method)) {
      return next.handle();
    }

    const rawKey = request.headers['idempotency-key'];
    if (!rawKey || typeof rawKey !== 'string') {
      return next.handle();
    }

    const userId = request.user?.id || request.user?.userId || 'system';
    const routePath = request.route?.path || request.url?.split('?')[0] || '';
    const key = `${userId}:${request.method}:${routePath}:${rawKey}`;

    return from(this.handleIdempotency(key, next));
  }

  private async handleIdempotency(
    key: string,
    next: CallHandler,
  ): Promise<any> {
    const repo = this.dataSource.getRepository(IdempotencyKey);
    const now = Date.now();

    // Atomically claim the key. Because `id` is the PRIMARY KEY, two concurrent
    // requests with the same key cannot both INSERT: the loser hits a unique
    // violation (QueryFailedError) and is treated as a duplicate. This closes
    // the concurrent double-submit race that `save()` (upsert) allowed.
    let claim: { state: 'cached' | 'processing' | 'claimed'; response?: any };
    try {
      claim = await this.dataSource.transaction(async (manager) => {
        const txRepo = manager.getRepository(IdempotencyKey);
        const existing = await txRepo.findOne({ where: { id: key } });

        if (existing) {
          if (existing.expiresAt > now) {
            if (existing.status === 'PROCESSING') {
              return { state: 'processing' };
            }
            return { state: 'cached', response: existing.response };
          }
          await txRepo.delete(key);
        }

        await txRepo.insert({
          id: key,
          status: 'PROCESSING',
          expiresAt: now + this.TTL,
        });
        return { state: 'claimed' };
      });
    } catch (error) {
      // Unique violation on the PK => another concurrent request claimed the key first.
      if (error instanceof QueryFailedError) {
        throw new ConflictException(
          'Giao dịch đang được xử lý, vui lòng không gửi trùng lặp.',
        );
      }
      throw error;
    }

    if (claim.state === 'processing') {
      throw new ConflictException(
        'Giao dịch đang được xử lý, vui lòng không gửi trùng lặp.',
      );
    }
    if (claim.state === 'cached') {
      return claim.response;
    }

    try {
      // Execute the actual route handler
      const response = await lastValueFrom(next.handle(), {
        defaultValue: null,
      });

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
