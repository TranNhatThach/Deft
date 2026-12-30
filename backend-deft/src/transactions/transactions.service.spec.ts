import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { TransactionsService } from './transactions.service';
import { IncomesController } from './incomes.controller';
import { PrismaService } from '../prisma/prisma.service';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';
import { CreateIncomeDto } from './dto/create-income.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';
import { computePeriodBurnMetrics, parseUtcDate } from '../common/utils/date.util';

describe('TransactionsService & IncomesController', () => {
  let service: TransactionsService;
  let prismaMock: any;
  let alertsService: BudgetAlertsService;

  const mockPeriod = {
    id: 'period-1',
    user_id: 'user-1',
    total_limit: 10000000,
    status: 'open',
    start_date: new Date('2026-07-01T00:00:00.000Z'),
    end_date: new Date('2026-07-31T00:00:00.000Z'),
  };

  const expenseCat = {
    id: 'cat-1',
    user_id: 'user-1',
    name: 'Ăn uống',
    type: 'expense',
    created_at: new Date(),
    updated_at: new Date(),
  };

  beforeEach(async () => {
    prismaMock = {
      $transaction: jest.fn(async (fn: any) => fn(prismaMock)),
      user: { findUnique: jest.fn().mockResolvedValue({ currency: 'VND', notifications_enabled: true }) },
      budgetPeriod: { findFirst: jest.fn(), findUnique: jest.fn() },
      category: { findUnique: jest.fn() },
      transaction: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
        aggregate: jest.fn(),
      },
      budget: { findUnique: jest.fn(), update: jest.fn() },
      alertLog: { findMany: jest.fn().mockResolvedValue([]), createMany: jest.fn().mockResolvedValue({ count: 1 }) },
      notification: { create: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        BudgetAlertsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
    alertsService = module.get<BudgetAlertsService>(BudgetAlertsService);
  });

  describe('create and threshold alerts', () => {
    it('calculates burn rate & forecast when hitting 70% threshold and batches alertLog queries (happy path)', async () => {
      prismaMock.budgetPeriod.findFirst.mockResolvedValue(mockPeriod);
      prismaMock.budgetPeriod.findUnique.mockResolvedValue(mockPeriod);
      prismaMock.category.findUnique.mockResolvedValue(expenseCat);
      prismaMock.transaction.create.mockResolvedValue({
        id: 'tx-70',
        user_id: 'user-1',
        category_id: 'cat-1',
        budget_period_id: 'period-1',
        amount: 7000000,
        type: 'expense',
        note: 'Tiệc tùng',
        transaction_date: new Date('2026-07-10T18:30:00.000Z'),
        created_at: new Date(),
        updated_at: new Date(),
        category: expenseCat,
      });
      prismaMock.transaction.aggregate.mockResolvedValue({ _sum: { amount: 7000000 } });
      prismaMock.budget.findUnique.mockResolvedValue({
        id: 'budget-1',
        limit_amount: 10000000,
        spent_amount: 0,
        category: expenseCat,
      });

      const res = await service.create('user-1', {
        category_id: 'cat-1',
        amount: 7000000,
        type: 'expense',
        transaction_date: '2026-07-10T18:30:00.000Z',
      });

      expect(res.formatted_amount).toBe('-7.000.000 ₫');
      expect(prismaMock.alertLog.findMany).toHaveBeenCalledTimes(1);
      const seventyCall = prismaMock.notification.create.mock.calls.find(
        (call: any) => call[0].data.metadata?.threshold === 70,
      );
      expect(seventyCall).toBeDefined();
      expect(seventyCall[0].data.metadata.days_passed).toBe(10);
      expect(seventyCall[0].data.metadata.burn_rate_per_day).toBe(700000);
      expect(seventyCall[0].data.metadata.forecast_days_left).toBe(4);
    });

    it('matches end_date inclusively using UTC date-only comparison', async () => {
      prismaMock.budgetPeriod.findFirst.mockResolvedValue(mockPeriod);
      prismaMock.budgetPeriod.findUnique.mockResolvedValue(mockPeriod);
      prismaMock.category.findUnique.mockResolvedValue(expenseCat);
      prismaMock.transaction.create.mockResolvedValue({
        id: 'tx-end',
        user_id: 'user-1',
        category_id: 'cat-1',
        budget_period_id: 'period-1',
        amount: 50000,
        type: 'expense',
        transaction_date: new Date('2026-07-31T23:45:00.000Z'),
        created_at: new Date(),
        updated_at: new Date(),
        category: expenseCat,
      });
      prismaMock.transaction.aggregate.mockResolvedValue({ _sum: { amount: 50000 } });
      prismaMock.budget.findUnique.mockResolvedValue(null);

      await service.create('user-1', {
        category_id: 'cat-1',
        amount: 50000,
        type: 'expense',
        transaction_date: '2026-07-31T23:45:00.000Z',
      });

      expect(prismaMock.budgetPeriod.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            start_date: { lte: new Date('2026-07-31T00:00:00.000Z') },
            end_date: { gte: new Date('2026-07-31T00:00:00.000Z') },
          }),
        }),
      );
    });

    it('rejects category type mismatch and missing open period', async () => {
      prismaMock.budgetPeriod.findFirst.mockResolvedValue(null);
      await expect(
        service.create('user-1', {
          category_id: 'cat-1',
          amount: 100000,
          type: 'expense',
          transaction_date: '2026-07-29',
        }),
      ).rejects.toThrow(BadRequestException);

      prismaMock.budgetPeriod.findFirst.mockResolvedValue(mockPeriod);
      prismaMock.category.findUnique.mockResolvedValue({ ...expenseCat, type: 'income' });
      await expect(
        service.create('user-1', {
          category_id: 'cat-1',
          amount: 100000,
          type: 'expense',
          transaction_date: '2026-07-29',
        }),
      ).rejects.toThrow(BadRequestException);

      prismaMock.category.findUnique.mockResolvedValue(null);
      await expect(
        service.create('user-1', {
          category_id: 'missing',
          amount: 100000,
          type: 'expense',
          transaction_date: '2026-07-29',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('skips creating notifications when notifications_enabled is false but still updates spent_amount', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ currency: 'VND', notifications_enabled: false });
      prismaMock.budgetPeriod.findFirst.mockResolvedValue(mockPeriod);
      prismaMock.budgetPeriod.findUnique.mockResolvedValue(mockPeriod);
      prismaMock.category.findUnique.mockResolvedValue(expenseCat);
      prismaMock.transaction.create.mockResolvedValue({
        id: 'tx-silent',
        user_id: 'user-1',
        category_id: 'cat-1',
        budget_period_id: 'period-1',
        amount: 9000000,
        type: 'expense',
        transaction_date: new Date('2026-07-10T00:00:00.000Z'),
        created_at: new Date(),
        updated_at: new Date(),
        category: expenseCat,
      });
      prismaMock.transaction.aggregate.mockResolvedValue({ _sum: { amount: 9000000 } });
      prismaMock.budget.findUnique.mockResolvedValue({ id: 'b-1', limit_amount: 10000000, spent_amount: 0, category: expenseCat });

      await service.create('user-1', {
        category_id: 'cat-1',
        amount: 9000000,
        type: 'expense',
        transaction_date: '2026-07-10',
      });

      expect(prismaMock.budget.update).toHaveBeenCalledWith({
        where: { id: 'b-1' },
        data: { spent_amount: 9000000 },
      });
      expect(prismaMock.notification.create).not.toHaveBeenCalled();
    });

    it('skips duplicate notifications when alertLog.createMany returns count=0 (concurrency guard)', async () => {
      prismaMock.budgetPeriod.findUnique.mockResolvedValue(mockPeriod);
      prismaMock.transaction.aggregate.mockResolvedValue({ _sum: { amount: 8000000 } });
      prismaMock.budget.findUnique.mockResolvedValue({ id: 'b-1', limit_amount: 10000000, spent_amount: 0, category: expenseCat });
      prismaMock.alertLog.createMany.mockResolvedValue({ count: 0 });

      await alertsService.recalculateAndAlert(prismaMock, {
        userId: 'user-1',
        periodId: 'period-1',
        categoryId: 'cat-1',
        referenceDate: new Date('2026-07-10T00:00:00.000Z'),
        currency: 'VND',
        notificationsEnabled: true,
      });

      expect(prismaMock.notification.create).not.toHaveBeenCalled();
    });
  });

  describe('update, remove, findAll, and IncomesController', () => {
    it('deduplicates recalculation and allows note=null on update', async () => {
      prismaMock.transaction.findUnique.mockResolvedValue({
        id: 'tx-1',
        user_id: 'user-1',
        category_id: 'cat-1',
        budget_period_id: 'period-1',
        amount: 100000,
        type: 'expense',
        note: 'Old note',
        transaction_date: new Date('2026-07-10T00:00:00.000Z'),
      });
      prismaMock.category.findUnique.mockResolvedValue(expenseCat);
      prismaMock.transaction.update.mockResolvedValue({
        id: 'tx-1',
        user_id: 'user-1',
        category_id: 'cat-1',
        budget_period_id: 'period-1',
        amount: 200000,
        type: 'expense',
        note: null,
        transaction_date: new Date('2026-07-10T00:00:00.000Z'),
        created_at: new Date(),
        updated_at: new Date(),
        category: expenseCat,
      });
      const spy = jest.spyOn(alertsService, 'recalculateAndAlert').mockResolvedValue(undefined);

      const res = await service.update('user-1', 'tx-1', { amount: 200000, note: null });
      expect(res.note).toBeNull();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('rejects cross-tenant RBAC access on findOne, update, remove', async () => {
      prismaMock.transaction.findUnique.mockResolvedValue({ id: 'tx-1', user_id: 'other-user', type: 'expense' });
      await expect(service.findOne('user-1', 'tx-1')).rejects.toThrow(ForbiddenException);
      await expect(service.update('user-1', 'tx-1', { amount: 100 })).rejects.toThrow(ForbiddenException);
      await expect(service.remove('user-1', 'tx-1')).rejects.toThrow(ForbiddenException);
    });

    it('IncomesController avoids double findOne query and rejects expense records', async () => {
      const controller = new IncomesController(service);
      prismaMock.transaction.findUnique.mockResolvedValue({
        id: 'tx-exp',
        user_id: 'user-1',
        category_id: 'cat-1',
        type: 'expense',
        amount: 100000,
        transaction_date: new Date('2026-07-10T00:00:00.000Z'),
      });

      await expect(
        controller.update(
          { userId: 'user-1', email: 'user-1@deft.app', currency: 'VND', notificationsEnabled: true },
          'tx-exp',
          { amount: 500000 },
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.transaction.findUnique).toHaveBeenCalledTimes(1);
    });

    it('applies search and budget_period_id filters in findAll and validates DTO bounds', async () => {
      prismaMock.transaction.findMany.mockResolvedValue([]);
      prismaMock.transaction.count.mockResolvedValue(0);

      await service.findAll('user-1', {
        budget_period_id: '550e8400-e29b-41d4-a716-446655440000',
        search: 'coffee',
        page: 1,
        limit: 10,
      });

      expect(prismaMock.transaction.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            user_id: 'user-1',
            budget_period_id: '550e8400-e29b-41d4-a716-446655440000',
            OR: [
              { note: { contains: 'coffee', mode: 'insensitive' } },
              { category: { name: { contains: 'coffee', mode: 'insensitive' } } },
            ],
          }),
        }),
      );

      const zeroIncome = plainToInstance(CreateIncomeDto, {
        category_id: '550e8400-e29b-41d4-a716-446655440000',
        amount: 0,
        transaction_date: '2026-07-10',
      });
      expect((await validate(zeroIncome)).length).toBeGreaterThan(0);

      const badLimit = plainToInstance(QueryTransactionsDto, { limit: 500 });
      expect((await validate(badLimit)).length).toBeGreaterThan(0);
    });

    it('applies min_amount, max_amount, and sort=amount_desc in findAll', async () => {
      prismaMock.transaction.findMany.mockResolvedValue([]);
      prismaMock.transaction.count.mockResolvedValue(0);

      await service.findAll('user-1', {
        min_amount: 50000,
        max_amount: 500000,
        sort: 'amount_desc',
        page: 1,
        limit: 5,
      });

      expect(prismaMock.transaction.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            amount: { gte: 50000, lte: 500000 },
          }),
          orderBy: [{ amount: 'desc' }, { transaction_date: 'desc' }],
          take: 5,
        }),
      );
    });

    it('rejects update and remove on transactions belonging to a closed period (HIGH-1)', async () => {
      prismaMock.transaction.findUnique.mockResolvedValue({
        id: 'tx-closed',
        user_id: 'user-1',
        category_id: 'cat-1',
        budget_period_id: 'period-closed',
        amount: 100000,
        type: 'expense',
        transaction_date: new Date('2026-06-15T00:00:00.000Z'),
        budget_period: { status: 'closed' },
      });

      await expect(service.update('user-1', 'tx-closed', { amount: 250000 })).rejects.toThrow(BadRequestException);
      await expect(service.remove('user-1', 'tx-closed')).rejects.toThrow(BadRequestException);
      expect(prismaMock.transaction.update).not.toHaveBeenCalled();
      expect(prismaMock.transaction.delete).not.toHaveBeenCalled();
    });

    it('preserves decimal burn rate for small non-VND spend and rejects invalid calendar dates', () => {
      const metrics = computePeriodBurnMetrics(
        new Date('2026-07-01T00:00:00.000Z'),
        new Date('2026-07-31T00:00:00.000Z'),
        4.5,
        30,
        new Date('2026-07-10T00:00:00.000Z'),
      );
      expect(metrics.burnRatePerDay).toBe(0.45);
      expect(metrics.forecastDaysLeft).toBe(57);
      expect(() => parseUtcDate('2026-02-31', 'start_date')).toThrow(BadRequestException);
      expect(parseUtcDate('2026-02-28', 'start_date').toISOString()).toBe('2026-02-28T00:00:00.000Z');
    });

    it('omits receipt_image blob in findAll and computes has_receipt via lightweight query (EVO-009)', async () => {
      const txRow = {
        id: 'tx-with-receipt',
        user_id: 'user-1',
        category_id: 'cat-1',
        budget_period_id: 'period-1',
        amount: 45000,
        type: 'expense',
        note: 'Cà phê',
        transaction_date: new Date('2026-07-10T00:00:00.000Z'),
        created_at: new Date(),
        updated_at: new Date(),
        category: expenseCat,
      };
      const txNoReceipt = { ...txRow, id: 'tx-plain', note: 'Gửi xe' };

      prismaMock.transaction.findMany
        .mockResolvedValueOnce([txRow, txNoReceipt])
        .mockResolvedValueOnce([{ id: 'tx-with-receipt' }]);
      prismaMock.transaction.count.mockResolvedValue(2);

      const res = await service.findAll('user-1', { page: 1, limit: 20 });

      const firstCallArgs = prismaMock.transaction.findMany.mock.calls[0][0];
      expect(firstCallArgs.select).toBeDefined();
      expect(firstCallArgs.select.receipt_image).toBeUndefined();
      expect(firstCallArgs.include).toBeUndefined();

      expect(res.data[0].has_receipt).toBe(true);
      expect(res.data[0].receipt_image).toBeUndefined();
      expect(res.data[1].has_receipt).toBe(false);
    });
  });
});
