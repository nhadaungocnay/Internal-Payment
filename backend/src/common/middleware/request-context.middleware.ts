import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { RequestContextStorage, UserContext } from '../context/request-context.storage';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const context: UserContext = {};
    RequestContextStorage.run(context, () => {
      next();
    });
  }
}
