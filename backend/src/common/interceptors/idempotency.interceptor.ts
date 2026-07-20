import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  ConflictException,
} from '@nestjs/common';
import { Observable } from 'rxjs';

const IDEMPOTENCY_CACHE = new Map<string, number>();
const TTL = 10000; // 10 seconds

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const idempotencyKey = request.headers['idempotency-key'];

    if (!idempotencyKey) {
      return next.handle();
    }

    const now = Date.now();
    const cachedTime = IDEMPOTENCY_CACHE.get(idempotencyKey);

    if (cachedTime && now - cachedTime < TTL) {
      throw new ConflictException('Duplicate request detected. Please wait.');
    }

    IDEMPOTENCY_CACHE.set(idempotencyKey, now);

    // Simple cleanup to prevent memory leaks if many keys are stored
    if (IDEMPOTENCY_CACHE.size > 5000) {
      this.cleanupCache(now);
    }

    return next.handle();
  }

  private cleanupCache(now: number) {
    for (const [key, time] of IDEMPOTENCY_CACHE.entries()) {
      if (now - time > TTL) {
        IDEMPOTENCY_CACHE.delete(key);
      }
    }
  }
}
