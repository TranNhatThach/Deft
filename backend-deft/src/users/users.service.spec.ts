import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { NotFoundException } from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

describe('UsersService', () => {
  let service: UsersService;
  let prismaMock: any;

  const sampleUser = {
    id: 'u-1',
    email: 'user@deft.app',
    display_name: 'Minh',
    currency: 'VND',
    notifications_enabled: true,
    consent_accepted_at: new Date('2026-12-01T00:00:00.000Z'),
    privacy_policy_version: '2026-12-01',
    created_at: new Date('2026-12-01T00:00:00.000Z'),
    updated_at: new Date('2026-12-01T00:00:00.000Z'),
  };

  beforeEach(async () => {
    prismaMock = {
      $transaction: jest.fn(async (fn: any) => fn(prismaMock)),
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      transaction: { deleteMany: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      alertLog: { deleteMany: jest.fn() },
      budget: { deleteMany: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      budgetPeriod: { deleteMany: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      category: { deleteMany: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      savingsGoal: { deleteMany: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      recurringTransaction: { deleteMany: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      passwordResetToken: { deleteMany: jest.fn() },
      notification: { deleteMany: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      feedback: { deleteMany: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      activityLog: { deleteMany: jest.fn() },
      refreshToken: { deleteMany: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: ConfigService, useValue: { get: jest.fn(() => 'admin@deft.app') } },
      ],
    }).compile();
    service = module.get<UsersService>(UsersService);
  });

  it('returns user profile with privacy and notification fields (happy path)', async () => {
    prismaMock.user.findUnique.mockResolvedValue(sampleUser);
    const res = await service.getMe('u-1');
    expect(res.notifications_enabled).toBe(true);
    expect(res.privacy_policy_version).toBe('2026-12-01');
    expect(res.consent_accepted_at).toBe('2026-12-01T00:00:00.000Z');
    expect(res.is_admin).toBe(false);
  });

  it('sets is_admin=true when user email matches ADMIN_EMAILS allowlist', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ ...sampleUser, email: 'Admin@Deft.App' });
    const res = await service.getMe('u-1');
    expect(res.is_admin).toBe(true);
  });

  it('throws NotFoundException on missing user for getMe, deleteMe, exportMe', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await expect(service.getMe('missing')).rejects.toThrow(NotFoundException);
    await expect(service.deleteMe('missing')).rejects.toThrow(NotFoundException);
    await expect(service.exportMe('missing')).rejects.toThrow(NotFoundException);
  });

  it('validates supported currencies and rejects unsupported ones in UpdateUserDto', async () => {
    const valid = plainToInstance(UpdateUserDto, { currency: 'USD', notifications_enabled: false });
    expect((await validate(valid)).length).toBe(0);

    const invalid = plainToInstance(UpdateUserDto, { currency: 'BTC', display_name: 'A' });
    const errors = await validate(invalid);
    expect(errors.map((e) => e.property)).toEqual(expect.arrayContaining(['currency', 'display_name']));
  });

  it('deletes all user data in FK-safe order inside transaction', async () => {
    const order: string[] = [];
    prismaMock.user.findUnique.mockResolvedValue({ id: 'u-1' });
    prismaMock.transaction.deleteMany.mockImplementation(async () => order.push('tx'));
    prismaMock.alertLog.deleteMany.mockImplementation(async () => order.push('alert'));
    prismaMock.budget.deleteMany.mockImplementation(async () => order.push('budget'));
    prismaMock.budgetPeriod.deleteMany.mockImplementation(async () => order.push('period'));
    prismaMock.category.deleteMany.mockImplementation(async () => order.push('category'));
    prismaMock.savingsGoal.deleteMany.mockImplementation(async () => order.push('goal'));
    prismaMock.notification.deleteMany.mockImplementation(async () => order.push('notif'));
    prismaMock.feedback.deleteMany.mockImplementation(async () => order.push('feedback'));
    prismaMock.activityLog.deleteMany.mockImplementation(async () => order.push('activityLog'));
    prismaMock.refreshToken.deleteMany.mockImplementation(async () => order.push('token'));
    prismaMock.user.delete.mockImplementation(async () => order.push('user'));

    await service.deleteMe('u-1');
    expect(order.indexOf('tx')).toBeLessThan(order.indexOf('category'));
    expect(order.indexOf('budget')).toBeLessThan(order.indexOf('category'));
    expect(order.indexOf('activityLog')).toBeLessThan(order.indexOf('user'));
    expect(order[order.length - 1]).toBe('user');
  });

  it('exportMe excludes password_hash and refresh_tokens', async () => {
    prismaMock.user.findUnique.mockResolvedValue(sampleUser);
    const exported = await service.exportMe('u-1');
    expect((exported.user as any).password_hash).toBeUndefined();
    expect((exported as any).refresh_tokens).toBeUndefined();
    expect(exported.savings_goals).toEqual([]);
    expect(exported.recurring_transactions).toEqual([]);
    expect(exported.feedbacks).toEqual([]);
  });

  it('merges ui_preferences on updateMe and rejects invalid reminderTime', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      ...sampleUser,
      ui_preferences: { theme: 'dark', musicVolume: 0.4 },
    });
    prismaMock.user.update.mockImplementation(async ({ data }: any) => ({
      ...sampleUser,
      ui_preferences: data.ui_preferences,
    }));
    const updated = await service.updateMe('u-1', {
      ui_preferences: { packSelection: 'cute-pastel', reminderEnabled: true, reminderTime: '20:30' },
    });
    expect(updated.ui_preferences).toEqual({
      theme: 'dark',
      musicVolume: 0.4,
      packSelection: 'cute-pastel',
      reminderEnabled: true,
      reminderTime: '20:30',
    });

    const badPrefs = plainToInstance(UpdateUserDto, {
      ui_preferences: { reminderTime: '25:99' },
    });
    expect((await validate(badPrefs)).length).toBeGreaterThan(0);
  });
});
