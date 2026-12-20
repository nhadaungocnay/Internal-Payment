import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { csrfCookieMiddleware } from './auth/csrf.middleware';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { winstonLogger } from './logger/winston.logger';
import { GlobalExceptionFilter } from './utils/filters/global-exception.filter';
import { EmptyStringToNullPipe } from './utils/pipes/empty-string.pipe';
import { isCorsOriginAllowed } from './utils/cors.util';

// Force Node.js to use UTC globally so the pg driver interprets
// `timestamp without time zone` columns as UTC on both read and write.
// Fixes timezone offset bug where GMT+7 was wrongly subtracted on read.
process.env.TZ = 'UTC';

async function bootstrap() {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.DB_SYNCHRONIZE === 'true'
  ) {
    throw new Error(
      'FATAL SECURITY MISCONFIGURATION: DB_SYNCHRONIZE=true is strictly forbidden in production. Use migrations.',
    );
  }

  const dbType = process.env.DB_TYPE || 'mssql';
  if (
    process.env.NODE_ENV === 'production' &&
    dbType === 'mssql' &&
    !process.env.DB_PASSWORD
  ) {
    throw new Error(
      `FATAL SECURITY MISCONFIGURATION: DB_PASSWORD is required for production database (${dbType}).`,
    );
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: winstonLogger,
  });
  app.set('trust proxy', 1);
  app.use(cookieParser());
  app.use(csrfCookieMiddleware);

  // Security Headers
  app.use(helmet());

  // [DEBT]: ARCH-M02 Global API prefix 'v1' is managed per-controller to avoid breaking unversioned health/setup endpoints. Upgrade: API v2 redesign.

  // Enable CORS
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      const isProduction = process.env.NODE_ENV === 'production';
      const allowedOrigins = process.env.CORS_ORIGIN
        ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim())
        : isProduction
          ? []
          : [
              'http://localhost:3000',
              'http://localhost:3001',
              'http://127.0.0.1:3000',
              'http://127.0.0.1:3001',
            ];

      if (isCorsOriginAllowed(origin, allowedOrigins, isProduction)) {
        return callback(null, true);
      }
      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  });

  // Validation Pipe & Empty String Sanitization
  app.useGlobalPipes(
    new EmptyStringToNullPipe(),
    new ValidationPipe({ transform: true, whitelist: true }),
  );

  // Global Exception Filter
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Swagger Configuration
  const config = new DocumentBuilder()
    .setTitle('Internal Payment System API')
    .setDescription('The Internal Payment System API description')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  if (process.env.NODE_ENV !== 'production') {
    SwaggerModule.setup('api/docs', app, document);
  }

  app.enableShutdownHooks();

  await app.listen(process.env.PORT ?? 3002);
}
bootstrap();
