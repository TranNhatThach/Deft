import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { WrappedService } from './wrapped.service';

describe('WrappedService (metrics, encouraging copy, IDOR, AI fallback)', () => {
  let service: WrappedService;
  let prismaMock: any;
  let configValues: Record<string, string | undefined>;

  const samplePeriod = {
    id: 'per-1',
    user_id: 'u-1',
    start_date: new Date('2026-12-01T00:00:00Z'),
    end_date: new Date('2026-12-31T00:00:00Z'),
    status: 'open',
    total_limit: 5000000,
  };

  beforeEach(async () => {
    configValues = { GEMINI_API_KEY: '' };
    prismaMock = {
      budgetPeriod: { findUnique: jest.fn() },
      user: { findUnique: jest.fn().mockResolvedValue({ currency: 'VND' }) },
      transaction: { findMany: jest.fn().mockResolvedValue([]) },
      savingsGoal: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WrappedService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: ConfigService,
          useValue: { get: jest.fn((key: string) => configValues[key]) },
        },
      ],
    }).compile();
    service = module.get<WrappedService>(WrappedService);
  });

  it('computes accurate metrics, streak, top categories, top goal, and Rank S (happy path)', async () => {
    prismaMock.budgetPeriod.findUnique.mockResolvedValue(samplePeriod);
    prismaMock.transaction.findMany.mockResolvedValue([
      { amount: 200000, type: 'expense', transaction_date: new Date('2026-12-01T10:00:00Z'), category_id: 'c-food', category: { id: 'c-food', name: 'Ăn uống', icon: 'utensils' } },
      { amount: 150000, type: 'expense', transaction_date: new Date('2026-12-02T10:00:00Z'), category_id: 'c-food', category: { id: 'c-food', name: 'Ăn uống', icon: 'utensils' } },
      { amount: 100000, type: 'expense', transaction_date: new Date('2026-12-03T10:00:00Z'), category_id: 'c-cf', category: { id: 'c-cf', name: 'Cà phê', icon: 'coffee' } },
      { amount: 50000, type: 'expense', transaction_date: new Date('2026-12-04T10:00:00Z'), category_id: 'c-cf', category: { id: 'c-cf', name: 'Cà phê', icon: 'coffee' } },
      { amount: 3000000, type: 'income', transaction_date: new Date('2026-12-05T10:00:00Z'), category_id: 'c-sal', category: { id: 'c-sal', name: 'Lương', icon: 'wallet' } },
    ]);
    prismaMock.savingsGoal.findMany.mockResolvedValue([
      { name: 'Laptop', saved_amount: 8500000, target_amount: 10000000 },
    ]);

    const res = await service.getWrapped('u-1', 'per-1');
    expect(res.rank).toBe('S');
    expect(res.metrics.total_spent).toBe(500000);
    expect(res.metrics.total_income).toBe(3000000);
    expect(res.metrics.net_saved).toBe(2500000);
    expect(res.metrics.streak_days).toBe(5);
    expect(res.top_categories[0]).toMatchObject({ name: 'Ăn uống', share_percent: 70 });
    expect(res.top_goal).toMatchObject({ name: 'Laptop', progress_percent: 85 });
    expect(res.copy.source).toBe('rule');
    expect(res.copy.tone).toBe('encouraging');
  });

  it('throws NotFoundException and ForbiddenException on missing or cross-tenant period (IDOR)', async () => {
    prismaMock.budgetPeriod.findUnique.mockResolvedValueOnce(null);
    await expect(service.getWrapped('u-1', 'missing')).rejects.toThrow(NotFoundException);

    prismaMock.budgetPeriod.findUnique.mockResolvedValueOnce({ ...samplePeriod, user_id: 'u-other' });
    await expect(service.getWrapped('u-1', 'per-1')).rejects.toThrow(ForbiddenException);
  });

  it('returns gentle comforting note when user has 0 transactions or exceeds 100% budget', async () => {
    prismaMock.budgetPeriod.findUnique.mockResolvedValue(samplePeriod);
    prismaMock.transaction.findMany.mockResolvedValueOnce([]);
    const empty = await service.getWrapped('u-1', 'per-1');
    expect(empty.copy.tone).toBe('gentle');
    expect(empty.metrics.transaction_count).toBe(0);

    prismaMock.transaction.findMany.mockResolvedValueOnce([
      { amount: 6000000, type: 'expense', transaction_date: new Date('2026-12-02T10:00:00Z'), category_id: 'c-food', category: { id: 'c-food', name: 'Ăn uống', icon: 'utensils' } },
    ]);
    const over = await service.getWrapped('u-1', 'per-1');
    expect(over.rank).toBe('C');
    expect(over.copy.tone).toBe('gentle');
    expect(over.copy.comfort_note.length).toBeGreaterThan(20);
  });

  it('falls back cleanly when Gemini API fails or times out', async () => {
    configValues.GEMINI_API_KEY = 'fake-test-key';
    const fetchSpy = jest.spyOn(global, 'fetch' as any).mockRejectedValue(new Error('timeout'));
    prismaMock.budgetPeriod.findUnique.mockResolvedValue(samplePeriod);
    prismaMock.transaction.findMany.mockResolvedValue([
      { amount: 400000, type: 'expense', transaction_date: new Date('2026-12-02T10:00:00Z'), category_id: 'c-food', category: { id: 'c-food', name: 'Ăn uống', icon: 'utensils' } },
    ]);

    const res = await service.getWrapped('u-1', 'per-1');
    expect(res.copy.source).toBe('rule');
    expect(res.copy.persona_title.length).toBeGreaterThan(3);
    fetchSpy.mockRestore();
  });
});
