import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';

const KNOWN_PLACEHOLDER_SECRETS = new Set([
  'change_in_prod',
  'change_me',
  'secret',
  'jwt_secret',
  'default_jwt_access_secret_deft',
  'default_jwt_refresh_secret_deft',
  'your_jwt_access_secret',
  'your_jwt_refresh_secret',
  'your_secret_here',
]);

const PLACEHOLDER_SUBSTRINGS = [
  'change_in_prod',
  'change_me',
  'default_jwt_access_secret',
  'default_jwt_refresh_secret',
];

const EPHEMERAL_TEST_SECRETS: Record<string, string> = {
  JWT_ACCESS_SECRET: crypto.randomBytes(32).toString('hex'),
  JWT_REFRESH_SECRET: crypto.randomBytes(32).toString('hex'),
};

function isPlaceholderSecret(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  if (KNOWN_PLACEHOLDER_SECRETS.has(normalized)) {
    return true;
  }
  return PLACEHOLDER_SUBSTRINGS.some((fragment) => normalized.includes(fragment));
}

function validateJwtSecret(name: string, value: unknown, isProduction: boolean, isTest: boolean): void {
  const str = typeof value === 'string' ? value.trim() : '';

  if (isTest && !str) {
    return;
  }

  if (!str) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  if (isProduction) {
    if (str.length < 32) {
      throw new Error(`${name} must be at least 32 characters in production`);
    }
    if (isPlaceholderSecret(str)) {
      throw new Error(`${name} must not use a placeholder or default value in production`);
    }
  }
}

export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const nodeEnv = String(config.NODE_ENV || 'development').toLowerCase();
  const isProduction = nodeEnv === 'production';
  const isTest = nodeEnv === 'test';

  validateJwtSecret('JWT_ACCESS_SECRET', config.JWT_ACCESS_SECRET, isProduction, isTest);
  validateJwtSecret('JWT_REFRESH_SECRET', config.JWT_REFRESH_SECRET, isProduction, isTest);

  if (
    isProduction &&
    typeof config.JWT_ACCESS_SECRET === 'string' &&
    typeof config.JWT_REFRESH_SECRET === 'string' &&
    config.JWT_ACCESS_SECRET.trim() === config.JWT_REFRESH_SECRET.trim()
  ) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be distinct in production');
  }

  if (config.PORT !== undefined && config.PORT !== '') {
    const port = Number(config.PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT must be an integer between 1 and 65535');
    }
  }

  return config;
}

export function getJwtSecret(
  configService: ConfigService,
  key: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET',
): string {
  const configured = configService.get<string>(key)?.trim();
  if (configured) {
    return configured;
  }

  const nodeEnv = (configService.get<string>('NODE_ENV') || process.env.NODE_ENV || '').toLowerCase();
  if (nodeEnv === 'test') {
    return EPHEMERAL_TEST_SECRETS[key];
  }

  throw new Error(`Missing required environment variable: ${key}`);
}

export function parseDurationToMs(raw: string | undefined, fallbackMs = 7 * 24 * 60 * 60 * 1000): number {
  if (!raw || typeof raw !== 'string') {
    return fallbackMs;
  }
  const match = raw.trim().match(/^(\d+)([smhd])$/i);
  if (!match) {
    return fallbackMs;
  }
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (!Number.isFinite(amount) || amount <= 0) {
    return fallbackMs;
  }
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * multipliers[unit];
}
