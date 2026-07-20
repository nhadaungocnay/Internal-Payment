import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ConflictException,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private cache = new Map<string, { response: any; expiresAt: number }>();
  private readonly TTL = 2 * 60 * 1000; // 2 minutes

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();

    if (!['POST', 'PUT', 'PATCH'].includes(request.method)) {
      return next.handle();
    }

    const key = request.headers['idempotency-key'];
    if (!key || typeof key !== 'string') {
      return next.handle();
    }

    const now = Date.now();
    this.cleanExpiredKeys(now);

    const cached = this.cache.get(key);
    if (cached) {
      if (cached.expiresAt > now) {
        if (cached.response === undefined) {
          throw new ConflictException(
            'Giao dịch đang được xử lý, vui lòng không gửi trùng lặp.'
          );
        }
        return of(cached.response);
      } else {
        this.cache.delete(key);
      }
    }

    // Set temporary state to mark as processing
    this.cache.set(key, { response: undefined, expiresAt: now + this.TTL });

    return next.handle().pipe(
      tap({
        next: (response) => {
          this.cache.set(key, { response, expiresAt: Date.now() + this.TTL });
        },
        error: () => {
          // If transaction failed, allow retry by deleting the key from cache
          this.cache.delete(key);
        },
      })
    );
  }

  private cleanExpiredKeys(now: number) {
    for (const [key, value] of this.cache.entries()) {
      if (value.expiresAt <= now) {
        this.cache.delete(key);
      }
    }
  }
}
