import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';

describe('JwtStrategy', () => {
  const prismaMock = {
    user: { findUnique: jest.fn() },
  };
  const configMock = {
    get: jest.fn((key: string) => (key === 'JWT_ACCESS_SECRET' ? 'x'.repeat(40) : undefined)),
  } as unknown as ConfigService;

  let strategy: JwtStrategy;

  beforeEach(() => {
    jest.clearAllMocks();
    strategy = new JwtStrategy(configMock, prismaMock as unknown as PrismaService);
  });

  it('returns userId and email using minimal select without password_hash (happy path)', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'u-1', email: 'a@deft.app' });
    const result = await strategy.validate({ sub: 'u-1', email: 'a@deft.app' });
    expect(result).toEqual({ userId: 'u-1', email: 'a@deft.app' });
    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'u-1' },
      select: { id: true, email: true },
    });
  });

  it('throws UnauthorizedException when user no longer exists', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await expect(strategy.validate({ sub: 'deleted-user', email: 'x@deft.app' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('never returns password_hash field even if mock provides extra properties', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'u-1',
      email: 'a@deft.app',
      password_hash: 'should-never-leak',
    });
    const result = await strategy.validate({ sub: 'u-1', email: 'a@deft.app' });
    expect((result as any).password_hash).toBeUndefined();
  });

  it('throws at construction when JWT_ACCESS_SECRET is missing outside test', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const emptyConfig = { get: jest.fn().mockReturnValue('') } as unknown as ConfigService;
    expect(() => new JwtStrategy(emptyConfig, prismaMock as unknown as PrismaService)).toThrow();
    process.env.NODE_ENV = prev;
  });
});
