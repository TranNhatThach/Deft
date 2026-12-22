import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { BudgetPeriodsService } from './budget-periods.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBudgetPeriodDto } from './dto/create-budget-period.dto';
import { UpdateBudgetPeriodDto } from './dto/update-budget-period.dto';

describe('BudgetPeriodsService', () => {
  let service: BudgetPeriodsService;
  let prismaMock: any;

  const openPeriod = {
    id: 'bp-1',
    user_id: 'user-1',
    start_date: new Date('2026-07-01T00:00:00.000Z'),
    end_date: new Date('2026-07-31T00:00:00.000Z'),
    total_limit: 15000000,
    status: 'open',
    created_at: new Date('2026-07-01T00:00:00.000Z'),
  };

  beforeEach(async () => {
    prismaMock = {
      $transaction: jest.fn(async (fn: any) => fn(prismaMock)),
      user: { findUnique: jest.fn().mockResolvedValue({ currency: 'VND' }) },
      budgetPeriod: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
      },
      budget: { findMany: jest.fn(), upsert: jest.fn() },
      transaction: { aggregate: jest.fn(), groupBy: jest.fn(), findMany: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [BudgetPeriodsService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();

    service = module.get<BudgetPeriodsService>(BudgetPeriodsService);
  });

  it('creates new period atomically while closing previous open periods (happy path)', async () => {
    prismaMock.budgetPeriod.create.mockResolvedValue(openPeriod);
    const res = await service.create('user-1', {
      start_date: '2026-07-01',
      end_date: '2026-07-31',
      total_limit: 15000000,
    });
    expect(prismaMock.$transaction).toHaveBeenCalled();
    expect(prismaMock.budgetPeriod.updateMany).toHaveBeenCalledWith({
      where: { user_id: 'user-1', status: 'open' },
      data: { status: 'closed' },
    });
    expect(res.formatted_total_limit).toBe('15.000.000 ₫');
  });

  it('rejects start_date >= end_date and overflow amounts via DTO', async () => {
    await expect(
      service.create('user-1', { start_date: '2026-07-31', end_date: '2026-07-01', total_limit: 1000 }),
    ).rejects.toThrow(BadRequestException);

    const overflowCreate = plainToInstance(CreateBudgetPeriodDto, {
      start_date: '2026-07-01',
      end_date: '2026-07-31',
      total_limit: 1000000000000,
    });
    expect((await validate(overflowCreate)).length).toBeGreaterThan(0);

    const overflowUpdate = plainToInstance(UpdateBudgetPeriodDto, { total_limit: 1000000000000 });
    expect((await validate(overflowUpdate)).length).toBeGreaterThan(0);
  });

  it('rejects updating or closing a closed period and enforces RBAC', async () => {
    prismaMock.budgetPeriod.findUnique.mockResolvedValue({ ...openPeriod, status: 'closed' });
    await expect(service.update('user-1', 'bp-1', { total_limit: 20000000 })).rejects.toThrow(BadRequestException);
    await expect(service.closePeriod('user-1', 'bp-1')).rejects.toThrow(BadRequestException);

    prismaMock.budgetPeriod.findUnique.mockResolvedValue({ ...openPeriod, user_id: 'other-user' });
    await expect(service.findOne('user-1', 'bp-1')).rejects.toThrow(ForbiddenException);
    await expect(service.getSummary('user-1', 'bp-1')).rejects.toThrow(ForbiddenException);
    await expect(service.getWeeklyAnalytics('user-1', 'bp-1')).rejects.toThrow(ForbiddenException);

    prismaMock.budgetPeriod.findUnique.mockResolvedValue(null);
    await expect(service.findOne('user-1', 'missing')).rejects.toThrow(NotFoundException);
  });

  it('getSummary returns income, cash_remaining, burn rate, and safe 0% share when spent=0', async () => {
    prismaMock.budgetPeriod.findUnique.mockResolvedValue(openPeriod);
    prismaMock.transaction.aggregate
      .mockResolvedValueOnce({ _sum: { amount: 0 } })
      .mockResolvedValueOnce({ _sum: { amount: 25000000 } });
    prismaMock.budget.findMany.mockResolvedValue([
      {
        category_id: 'c-1',
        limit_amount: 5000000,
        spent_amount: 0,
        category: { name: 'Ăn uống', icon: 'utensils' },
      },
    ]);

    const summary = await service.getSummary('user-1', 'bp-1');
    expect(summary.total_income).toBe(25000000);
    expect(summary.cash_remaining).toBe(25000000);
    expect(summary.burn_rate_per_day).toBe(0);
    expect(summary.safe_to_spend_per_day).toBeGreaterThanOrEqual(0);
    expect(summary.days_left).toBeGreaterThanOrEqual(0);
    expect(summary.forecast_days_left).toBeNull();
    expect(summary.by_category[0].share_of_total_percent).toBe(0);
  });

  it('copyBudgetsFromPeriod copies limits atomically and rejects closed/same/empty periods', async () => {
    const sourcePeriod = { ...openPeriod, id: 'bp-src', status: 'closed' };
    prismaMock.budgetPeriod.findUnique
      .mockResolvedValueOnce(openPeriod)
      .mockResolvedValueOnce(sourcePeriod)
      .mockResolvedValueOnce(openPeriod);
    prismaMock.budget.findMany
      .mockResolvedValueOnce([{ category_id: 'c-1', limit_amount: 3000000 }])
      .mockResolvedValueOnce([
        {
          id: 'b-new',
          budget_period_id: 'bp-1',
          category_id: 'c-1',
          limit_amount: 3000000,
          spent_amount: 500000,
          category: { id: 'c-1', name: 'Ăn uống', type: 'expense', created_at: new Date(), updated_at: new Date() },
        },
      ]);
    prismaMock.transaction.groupBy.mockResolvedValue([
      { category_id: 'c-1', _sum: { amount: 500000 } },
    ]);

    const copied = await service.copyBudgetsFromPeriod('user-1', 'bp-1', 'bp-src');
    expect(prismaMock.transaction.groupBy).toHaveBeenCalledTimes(1);
    expect(prismaMock.transaction.aggregate).not.toHaveBeenCalled();
    expect(prismaMock.budget.upsert).toHaveBeenCalledTimes(1);
    expect(copied[0].limit_amount).toBe(3000000);
    expect(copied[0].spent_amount).toBe(500000);

    await expect(service.copyBudgetsFromPeriod('user-1', 'bp-1', 'bp-1')).rejects.toThrow(BadRequestException);

    prismaMock.budgetPeriod.findUnique
      .mockResolvedValueOnce({ ...openPeriod, status: 'closed' })
      .mockResolvedValueOnce(sourcePeriod);
    await expect(service.copyBudgetsFromPeriod('user-1', 'bp-1', 'bp-src')).rejects.toThrow(BadRequestException);
  });

  it('getWeeklyAnalytics groups transactions into 4 buckets with category share percentages', async () => {
    prismaMock.budgetPeriod.findUnique.mockResolvedValue(openPeriod);
    prismaMock.transaction.findMany.mockResolvedValue([
      {
        amount: 2000000,
        type: 'income',
        transaction_date: new Date('2026-07-02T10:00:00.000Z'),
        category_id: 'c-inc',
        category: { id: 'c-inc', name: 'Lương', icon: 'wallet' },
      },
      {
        amount: 300000,
        type: 'expense',
        transaction_date: new Date('2026-07-03T10:00:00.000Z'),
        category_id: 'c-1',
        category: { id: 'c-1', name: 'Ăn uống', icon: 'utensils' },
      },
      {
        amount: 700000,
        type: 'expense',
        transaction_date: new Date('2026-07-06T10:00:00.000Z'),
        category_id: 'c-2',
        category: { id: 'c-2', name: 'Di chuyển', icon: 'car' },
      },
      {
        amount: 500000,
        type: 'expense',
        transaction_date: new Date('2026-07-10T10:00:00.000Z'),
        category_id: 'c-1',
        category: { id: 'c-1', name: 'Ăn uống', icon: 'utensils' },
      },
      {
        amount: 400000,
        type: 'expense',
        transaction_date: new Date('2026-07-20T10:00:00.000Z'),
        category_id: 'c-1',
        category: { id: 'c-1', name: 'Ăn uống', icon: 'utensils' },
      },
      {
        amount: 100000,
        type: 'expense',
        transaction_date: new Date('2026-07-28T10:00:00.000Z'),
        category_id: 'c-1',
        category: { id: 'c-1', name: 'Ăn uống', icon: 'utensils' },
      },
    ]);

    const analytics = await service.getWeeklyAnalytics('user-1', 'bp-1');
    const findManyArgs = prismaMock.transaction.findMany.mock.calls[0][0];
    expect(findManyArgs.select).toBeDefined();
    expect(findManyArgs.select.receipt_image).toBeUndefined();
    expect(findManyArgs.include).toBeUndefined();
    expect(analytics.weeks).toHaveLength(4);
    expect(analytics.weeks[0].total_income).toBe(2000000);
    expect(analytics.weeks[0].total_expense).toBe(1000000);
    expect(analytics.weeks[0].by_category[0].category_name).toBe('Di chuyển');
    expect(analytics.weeks[0].by_category[0].share_percent).toBe(70);
    expect(analytics.weeks[1].total_expense).toBe(500000);
    expect(analytics.weeks[2].total_expense).toBe(400000);
    expect(analytics.weeks[3].total_expense).toBe(100000);
    expect(analytics.total_expense).toBe(2000000);
    expect(analytics.average_weekly_expense).toBe(500000);
    expect(analytics.cash_remaining).toBe(0);
  });
});
