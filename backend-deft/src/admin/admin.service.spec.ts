import { ForbiddenException, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AdminGuard } from './admin.guard';
import { AdminService } from './admin.service';
import { isAdminEmail, maskEmail, parseAdminEmails } from './admin.util';
import { BroadcastAnnouncementDto } from './dto/broadcast-announcement.dto';
import { BulkUpdateFeedbackStatusDto } from './dto/bulk-update-feedback-status.dto';
import { QueryAdminFeedbackDto } from './dto/query-admin-feedback.dto';
import { QueryAdminUsersDto } from './dto/query-admin-users.dto';
import { UpdateFeedbackStatusDto } from './dto/update-feedback-status.dto';
import { PrismaService } from '../prisma/prisma.service';

describe('Admin module (RBAC, audit log, data minimization, operations)', () => {
  let service: AdminService;
  let guard: AdminGuard;
  let prismaMock: any;
  let configValues: Record<string, string | undefined>;

  const makeCtx = (userId?: string) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ user: userId ? { userId } : undefined }),
      }),
    }) as any;

  beforeEach(async () => {
    configValues = {
      ADMIN_EMAILS: ' founder@deft.vn , ops@deft.vn ',
      NODE_ENV: 'production',
      RESEND_API_KEY: 'configured-key',
      FEEDBACK_NOTIFY_EMAIL: 'ops@deft.vn',
      TURNSTILE_SECRET_KEY: '',
    };
    prismaMock = {
      user: {
        findUnique: jest.fn(),
        count: jest.fn(),
        findMany: jest.fn(),
      },
      transaction: {
        count: jest.fn(),
        findMany: jest.fn(),
      },
      budgetPeriod: { count: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      savingsGoal: { count: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      recurringTransaction: { count: jest.fn().mockResolvedValue(0), findMany: jest.fn().mockResolvedValue([]) },
      notification: { createMany: jest.fn() },
      feedback: {
        groupBy: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    };

    const configMock = {
      get: jest.fn((key: string) => configValues[key]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        AdminGuard,
        { provide: PrismaService, useValue: prismaMock },
        { provide: ConfigService, useValue: configMock },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
    guard = module.get<AdminGuard>(AdminGuard);
  });

  describe('admin.util', () => {
    it('parses normalized allowlist emails and fails closed when empty', () => {
      expect(Array.from(parseAdminEmails('A@DEFT.VN,  b@deft.vn , bad'))).toEqual([
        'a@deft.vn',
        'b@deft.vn',
      ]);
      expect(parseAdminEmails('')).toEqual(new Set());
      expect(parseAdminEmails(undefined)).toEqual(new Set());
    });

    it('masks emails cleanly for privacy-minimized views', () => {
      expect(maskEmail('minhanh@deft.vn')).toBe('mi***@deft.vn');
      expect(maskEmail('a@deft.vn')).toBe('a***@deft.vn');
      expect(maskEmail('invalid')).toBe('***');
    });

    it('matches admin emails case-insensitively and rejects when unset', () => {
      const cfg = { get: jest.fn(() => configValues.ADMIN_EMAILS) } as any;
      expect(isAdminEmail('OPS@DEFT.VN', cfg)).toBe(true);
      expect(isAdminEmail('user@deft.vn', cfg)).toBe(false);
      configValues.ADMIN_EMAILS = '';
      expect(isAdminEmail('founder@deft.vn', cfg)).toBe(false);
    });
  });

  describe('AdminGuard', () => {
    it('allows user whose DB email is in ADMIN_EMAILS (happy path)', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ email: 'Founder@Deft.vn' });
      await expect(guard.canActivate(makeCtx('u-admin'))).resolves.toBe(true);
    });

    it('throws UnauthorizedException when JWT userId is missing', async () => {
      await expect(guard.canActivate(makeCtx(undefined))).rejects.toThrow(UnauthorizedException);
    });

    it('throws ForbiddenException when email is not allowlisted', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ email: 'normal@deft.vn' });
      await expect(guard.canActivate(makeCtx('u-user'))).rejects.toThrow(ForbiddenException);
    });

    it('throws ForbiddenException when ADMIN_EMAILS is blank (fail-closed) or user deleted', async () => {
      configValues.ADMIN_EMAILS = '';
      prismaMock.user.findUnique.mockResolvedValue({ email: 'founder@deft.vn' });
      await expect(guard.canActivate(makeCtx('u-admin'))).rejects.toThrow(ForbiddenException);

      configValues.ADMIN_EMAILS = 'founder@deft.vn';
      prismaMock.user.findUnique.mockResolvedValue(null);
      await expect(guard.canActivate(makeCtx('u-deleted'))).rejects.toThrow(ForbiddenException);
    });
  });

  describe('AdminService', () => {
    it('returns overview metrics, adoption funnel, theme/mode stats, runtime flags, and 14-day series', async () => {
      prismaMock.user.count.mockResolvedValueOnce(12).mockResolvedValueOnce(9);
      prismaMock.transaction.count.mockResolvedValue(85);
      prismaMock.budgetPeriod.count.mockResolvedValue(14);
      prismaMock.savingsGoal.count.mockResolvedValue(9);
      prismaMock.recurringTransaction.count.mockResolvedValue(6);
      prismaMock.transaction.findMany
        .mockResolvedValueOnce([{ user_id: 'u-1' }, { user_id: 'u-2' }])
        .mockResolvedValueOnce([{ user_id: 'u-1' }, { user_id: 'u-2' }, { user_id: 'u-3' }])
        .mockResolvedValueOnce([{ created_at: new Date() }, { created_at: new Date() }]);
      prismaMock.budgetPeriod.findMany.mockResolvedValue([{ user_id: 'u-1' }, { user_id: 'u-2' }]);
      prismaMock.savingsGoal.findMany.mockResolvedValue([{ user_id: 'u-1' }]);
      prismaMock.recurringTransaction.findMany.mockResolvedValue([{ user_id: 'u-2' }]);
      prismaMock.feedback.groupBy
        .mockResolvedValueOnce([
          { status: 'open', _count: { _all: 3 } },
          { status: 'resolved', _count: { _all: 2 } },
        ])
        .mockResolvedValueOnce([
          { category: 'bug', _count: { _all: 2 } },
          { category: 'ux', _count: { _all: 3 } },
        ]);
      prismaMock.feedback.count.mockResolvedValue(1);
      prismaMock.user.findMany
        .mockResolvedValueOnce([{ created_at: new Date() }])
        .mockResolvedValueOnce([
          { ui_preferences: { packSelection: 'winter-frost', theme: 'dark' } },
          { ui_preferences: { packSelection: 'winter-frost', theme: 'light' } },
          { ui_preferences: null },
        ]);

      const res = await service.getOverview();
      expect(res.totals.users).toBe(12);
      expect(res.totals.new_users_7d).toBe(1);
      expect(res.totals.active_users_7d).toBe(2);
      expect(res.theme_distribution).toEqual([
        { pack_id: 'winter-frost', count: 2 },
        { pack_id: 'default', count: 1 },
      ]);
      expect(res.mode_distribution).toEqual({ light: 1, dark: 1, unset: 1 });
      expect(res.runtime.mail_configured).toBe(true);
      expect((res.runtime as any).RESEND_API_KEY).toBeUndefined();
      expect(res.activity_last_14_days).toHaveLength(14);
    });

    it('emits structured audit log when updating single or bulk feedback status', async () => {
      const logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
      const now = new Date('2026-12-25T10:00:00.000Z');
      prismaMock.feedback.findUnique.mockResolvedValue({ id: 'fb-1', status: 'open' });
      prismaMock.feedback.update.mockResolvedValue({
        id: 'fb-1',
        user_id: 'u-1',
        category: 'bug',
        message: 'Lỗi nút lưu',
        page_path: '/budgets',
        app_platform: 'web',
        status: 'resolved',
        created_at: now,
        updated_at: now,
        user: { display_name: 'An', email: 'an@gmail.com' },
      });

      const updated = await service.updateFeedbackStatus('u-admin', 'fb-1', { status: 'resolved' });
      expect(updated.status).toBe('resolved');
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('"action":"feedback.status_update"'));

      prismaMock.feedback.updateMany.mockResolvedValue({ count: 2 });
      const bulk = await service.bulkUpdateFeedbackStatus('u-admin', {
        ids: ['550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001'],
        status: 'triaged',
      });
      expect(bulk).toEqual({ updated_count: 2, status: 'triaged' });
      expect(prismaMock.feedback.updateMany).toHaveBeenCalledWith({
        where: {
          id: {
            in: [
              '550e8400-e29b-41d4-a716-446655440000',
              '550e8400-e29b-41d4-a716-446655440001',
            ],
          },
        },
        data: { status: 'triaged' },
      });
      logSpy.mockRestore();
    });

    it('broadcasts announcement to targeted audience and handles empty recipient list', async () => {
      const logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
      prismaMock.user.findMany.mockResolvedValueOnce([]);
      const emptyRes = await service.broadcastAnnouncement('u-admin', {
        title: 'Cập nhật beta',
        message: 'Đã thêm trang góp ý mới.',
        audience: 'active_7d',
      });
      expect(emptyRes).toEqual({ sent_count: 0, audience: 'active_7d' });
      expect(prismaMock.notification.createMany).not.toHaveBeenCalled();

      prismaMock.user.findMany.mockResolvedValueOnce([{ id: 'u-1' }, { id: 'u-2' }]);
      prismaMock.notification.createMany.mockResolvedValue({ count: 2 });
      const sentRes = await service.broadcastAnnouncement('u-admin', {
        title: 'Cập nhật v1.2',
        message: 'Đã phát hành theme mùa đông mới.',
        audience: 'notifications_on',
      });
      expect(sentRes).toEqual({ sent_count: 2, audience: 'notifications_on' });
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('"action":"announcement.broadcast"'));
      logSpy.mockRestore();
    });

    it('throws NotFoundException when updating status for missing feedback', async () => {
      prismaMock.feedback.findUnique.mockResolvedValue(null);
      await expect(
        service.updateFeedbackStatus('u-admin', 'missing', { status: 'triaged' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects invalid pagination, bulk IDs, broadcast payload, and statuses in DTOs', async () => {
      const badUsers = plainToInstance(QueryAdminUsersDto, { page: 0, limit: 200, activity: 'bad' });
      expect((await validate(badUsers)).length).toBeGreaterThan(0);

      const badFb = plainToInstance(QueryAdminFeedbackDto, { status: 'hacked', category: 'spam' });
      expect((await validate(badFb)).length).toBeGreaterThan(0);

      const badStatus = plainToInstance(UpdateFeedbackStatusDto, { status: 'deleted' });
      expect((await validate(badStatus)).length).toBeGreaterThan(0);

      const badBulk = plainToInstance(BulkUpdateFeedbackStatusDto, { ids: ['not-a-uuid'], status: 'resolved' });
      expect((await validate(badBulk)).length).toBeGreaterThan(0);

      const badBroadcast = plainToInstance(BroadcastAnnouncementDto, {
        title: 'Hi',
        message: 'ok',
        audience: 'everyone',
      });
      expect((await validate(badBroadcast)).map((e) => e.property)).toEqual(
        expect.arrayContaining(['title', 'message', 'audience']),
      );
    });
  });
});
