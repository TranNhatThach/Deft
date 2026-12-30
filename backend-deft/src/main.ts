import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as express from 'express';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { DEFAULT_DEV_CORS_ORIGINS } from './common/constants';

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

function buildCorsAllowlist(configService: ConfigService): Set<string> {
  const isProduction = (configService.get<string>('NODE_ENV') || '').toLowerCase() === 'production';
  const raw = configService.get<string>('CORS_ALLOWED_ORIGINS') || '';
  const configured = raw
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  if (configured.length > 0) {
    return new Set(configured);
  }
  return isProduction ? new Set() : new Set(DEFAULT_DEV_CORS_ORIGINS);
}

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  // Hide Express stack fingerprinting header
  app.disable('x-powered-by');

  const trustProxy = (configService.get<string>('TRUST_PROXY') || '').toLowerCase();
  if (trustProxy === 'true' || trustProxy === '1') {
    app.set('trust proxy', 1);
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  const allowedOrigins = buildCorsAllowlist(configService);
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }
      if (allowedOrigins.has(normalizeOrigin(origin))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();

  const port = Number(configService.get<string | number>('PORT')) || 3000;
  await app.listen(port, '0.0.0.0');
  logger.log(`Deft Backend running on port ${port}`);
}
bootstrap();
