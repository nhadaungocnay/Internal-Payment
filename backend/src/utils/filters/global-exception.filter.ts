import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

import { RequestContextStorage } from '../../common/context/request-context.storage';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      message = typeof res === 'string' ? res : (res as any).message || res;
    } else if (exception instanceof Error) {
      // M-02: Do not expose raw internal error message to client.
      // But log the real error message on server side.
      message = 'Internal server error';
    }

    const requestId = RequestContextStorage.getRequestId();
    const userId = RequestContextStorage.getUserId();

    this.logger.error(
      `[${request.method}] ${request.url} - ${status} - reqId=${requestId || 'N/A'} - userId=${userId || 'N/A'} - ${message}`,
      exception instanceof Error ? exception.stack : '',
    );

    response.status(status).json({
      code: `ERR_${status}`,
      message: message,
      data: null,
      timestamp: new Date().toISOString(),
      path: request.url,
      requestId: requestId || undefined,
    });
  }
}
