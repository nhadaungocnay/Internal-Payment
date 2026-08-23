import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { RequestContextStorage, UserContext } from '../context/request-context.storage';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const context: UserContext = {};

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const decoded = jwt.decode(token) as any;
        if (decoded && (decoded.sub || decoded.userId || decoded.id)) {
          context.userId = decoded.sub || decoded.userId || decoded.id;
          context.username = decoded.username;
        }
      } catch (e) {
        // Silently ignore decode failure
      }
    }

    RequestContextStorage.run(context, () => {
      next();
    });
  }
}
