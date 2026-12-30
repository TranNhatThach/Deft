import { PrismaService } from '../../prisma/prisma.service';
import { resolveUserCurrency, resolveUserPreferences } from './user-prefs.util';

describe('user-prefs.util', () => {
  const prismaMock = {
    user: { findUnique: jest.fn() },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('resolveUserPreferences', () => {
    it('reuses provided currency and notificationsEnabled with 0 DB queries (happy path)', async () => {
      const prefs = await resolveUserPreferences(
        prismaMock as unknown as PrismaService,
        'u-1',
        { currency: 'USD', notificationsEnabled: false },
      );
      expect(prefs).toEqual({ currency: 'USD', notificationsEnabled: false });
      expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    });

    it('falls back to DB when provided prefs are omitted or incomplete', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        currency: 'EUR',
        notifications_enabled: false,
      });

      const omitted = await resolveUserPreferences(
        prismaMock as unknown as PrismaService,
        'u-1',
      );
      expect(omitted).toEqual({ currency: 'EUR', notificationsEnabled: false });

      const partial = await resolveUserPreferences(
        prismaMock as unknown as PrismaService,
        'u-1',
        { currency: 'USD' },
      );
      expect(partial).toEqual({ currency: 'EUR', notificationsEnabled: false });
      expect(prismaMock.user.findUnique).toHaveBeenCalledTimes(2);
    });

    it('falls back to DB when provided currency is blank whitespace', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        currency: 'VND',
        notifications_enabled: true,
      });

      const prefs = await resolveUserPreferences(
        prismaMock as unknown as PrismaService,
        'u-1',
        { currency: '   ', notificationsEnabled: false },
      );
      expect(prefs).toEqual({ currency: 'VND', notificationsEnabled: true });
      expect(prismaMock.user.findUnique).toHaveBeenCalledTimes(1);
    });

    it('defaults to VND and notificationsEnabled=true when DB user is null', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      const prefs = await resolveUserPreferences(
        prismaMock as unknown as PrismaService,
        'missing-user',
      );
      expect(prefs).toEqual({ currency: 'VND', notificationsEnabled: true });
    });
  });

  describe('resolveUserCurrency', () => {
    it('reuses provided currency with 0 DB queries (happy path)', async () => {
      const currency = await resolveUserCurrency(
        prismaMock as unknown as PrismaService,
        'u-1',
        { currency: 'USD' },
      );
      expect(currency).toBe('USD');
      expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    });

    it('queries DB when currency is omitted or blank', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ currency: 'JPY' });

      expect(await resolveUserCurrency(prismaMock as unknown as PrismaService, 'u-1')).toBe('JPY');
      expect(
        await resolveUserCurrency(prismaMock as unknown as PrismaService, 'u-1', { currency: '  ' }),
      ).toBe('JPY');
      expect(prismaMock.user.findUnique).toHaveBeenCalledTimes(2);
    });

    it('defaults to VND when DB returns null user', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      expect(await resolveUserCurrency(prismaMock as unknown as PrismaService, 'u-missing')).toBe(
        'VND',
      );
    });
  });
});
