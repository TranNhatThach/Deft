import { ConfigService } from '@nestjs/config';
import { validateEnv, getJwtSecret, parseDurationToMs } from './env.validation';

describe('env.validation', () => {
  const validProd = {
    NODE_ENV: 'production',
    JWT_ACCESS_SECRET: 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0',
    JWT_REFRESH_SECRET: 'z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4j3i2h1g0',
    PORT: '3000',
  };

  it('accepts strong distinct secrets in production (happy path)', () => {
    expect(validateEnv(validProd)).toEqual(validProd);
  });

  it('rejects missing JWT secrets in production', () => {
    expect(() => validateEnv({ NODE_ENV: 'production' })).toThrow(/JWT_ACCESS_SECRET/);
    expect(() =>
      validateEnv({ ...validProd, JWT_REFRESH_SECRET: '' }),
    ).toThrow(/JWT_REFRESH_SECRET/);
  });

  it('rejects short (<32 chars) secrets in production', () => {
    expect(() =>
      validateEnv({ ...validProd, JWT_ACCESS_SECRET: 'too_short_secret' }),
    ).toThrow(/at least 32 characters/);
  });

  it('rejects placeholder secrets in production', () => {
    expect(() =>
      validateEnv({ ...validProd, JWT_ACCESS_SECRET: 'default_jwt_access_secret_deft_123456789012' }),
    ).toThrow(/placeholder/);
    expect(() =>
      validateEnv({ ...validProd, JWT_REFRESH_SECRET: 'please_change_in_prod_01234567890123456789' }),
    ).toThrow(/placeholder/);
  });

  it('rejects identical access and refresh secrets in production', () => {
    expect(() =>
      validateEnv({ ...validProd, JWT_REFRESH_SECRET: validProd.JWT_ACCESS_SECRET }),
    ).toThrow(/distinct/);
  });

  it('rejects missing secrets in development but allows empty in test', () => {
    expect(() => validateEnv({ NODE_ENV: 'development' })).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => validateEnv({ NODE_ENV: 'test' })).not.toThrow();
  });

  it('rejects invalid PORT values', () => {
    expect(() => validateEnv({ ...validProd, PORT: '99999' })).toThrow(/PORT/);
    expect(() => validateEnv({ ...validProd, PORT: 'abc' })).toThrow(/PORT/);
  });

  it('getJwtSecret returns ephemeral CSPRNG secret only in test mode', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'test';
    const testConfig = { get: jest.fn().mockReturnValue(undefined) } as unknown as ConfigService;
    const s1 = getJwtSecret(testConfig, 'JWT_ACCESS_SECRET');
    const s2 = getJwtSecret(testConfig, 'JWT_ACCESS_SECRET');
    expect(s1.length).toBeGreaterThanOrEqual(64);
    expect(s1).toBe(s2);

    process.env.NODE_ENV = 'production';
    expect(() => getJwtSecret(testConfig, 'JWT_ACCESS_SECRET')).toThrow(/Missing required/);
    process.env.NODE_ENV = prev;
  });

  it('parseDurationToMs parses valid units and falls back safely', () => {
    expect(parseDurationToMs('7d')).toBe(7 * 24 * 60 * 60 * 1000);
    expect(parseDurationToMs('24h')).toBe(24 * 60 * 60 * 1000);
    expect(parseDurationToMs('30m')).toBe(30 * 60 * 1000);
    expect(parseDurationToMs('45s')).toBe(45 * 1000);
    expect(parseDurationToMs('invalid', 1234)).toBe(1234);
    expect(parseDurationToMs(undefined, 5678)).toBe(5678);
  });
});
