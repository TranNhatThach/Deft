import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import {
  RecurringTransactionsService,
  advanceRecurringDate,
} from './recurring-transactions.service';
import { PrismaService } from '../prisma/prisma.service';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';
import { CreateRecurringTransactionDto } from './dto/create-recurring-transaction.dto';

describe('RecurringTransactionsService', () => {
  let service: RecurringTransactionsService;
  let prismaMock: any;
  let alertsMock: any;

  const baseCategory = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    user_id: 'u-1',
    name: 'Tiền nhà',
    type: 'expense',
    created_at: new Date(),
    updated_at: new Date(),
  };

  const baseItem = {
    id: 'rec-1',
    user_id: 'u-1',
    category_id: baseCategory.id,
    amount: 2500000,
    type: 'expense',
    note: 'Tiền phòng trọ',
    frequency: 'monthly',
    next_due_date: new Date('2026-01-31T00:00:00.000Z'),
    is_active: true,
    last_applied_at: null,
    created_at: new Date(),
    updated_at: new Date(),
    category: baseCategory,
  };

  beforeEach(async () => {
    prismaMock = {
      $transaction: jest.fn(async (fn: any) => fn(prismaMock)),
      user: { findUnique: jest.fn().mockResolvedValue({ currency: 'VND', notifications_enabled: true }) },
      category: { findUnique: jest.fn().mockResolvedValue(baseCategory) },
      budgetPeriod: { findFirst: jest.fn().mockResolvedValue({ id: 'bp-1' }) },
      transaction: { create: jest.fn() },
      recurringTransaction: {
        findMany: jest.fn().mockResolvedValue([baseItem]),
        findUnique: jest.fn().mockResolvedValue(baseItem),
        create: jest.fn().mockResolvedValue(baseItem),
        update: jest.fn().mockImplementation(async ({ data }: any) => ({ ...baseItem, ...data })),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        delete: jest.fn(),
      },
    };
    alertsMock = { recalculateAndAlert: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecurringTransactionsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: BudgetAlertsService, useValue: alertsMock },
      ],
    }).compile();

    service = module.get<RecurringTransactionsService>(RecurringTransactionsService);
  });

  it('advances monthly dates safely across short months (Jan 31 -> Feb 28)', () => {
    expect(advanceRecurringDate(new Date('2026-01-31T00:00:00.000Z'), 'monthly').toISOString()).toBe(
      '2026-02-28T00:00:00.000Z',
    );
    expect(advanceRecurringDate(new Date('2026-01-31T00:00:00.000Z'), 'weekly').toISOString()).toBe(
      '2026-02-07T00:00:00.000Z',
    );
    expect(advanceRecurringDate(new Date('2026-01-31T00:00:00.000Z'), 'daily').toISOString()).toBe(
      '2026-02-01T00:00:00.000Z',
    );
  });

  it('apply creates real transaction, recalculates alerts, and advances next_due_date (happy path)', async () => {
    prismaMock.transaction.create.mockResolvedValue({
      id: 'tx-1',
      user_id: 'u-1',
      category_id: baseCategory.id,
      budget_period_id: 'bp-1',
      amount: 2500000,
      type: 'expense',
      note: 'Tiền phòng trọ',
      transaction_date: new Date('2026-01-31T00:00:00.000Z'),
      created_at: new Date(),
      updated_at: new Date(),
      category: baseCategory,
    });

    const res = await service.apply('u-1', 'rec-1');
    expect(res.transaction.amount).toBe(2500000);
    expect(res.recurring.next_due_date).toBe('2026-02-28');
    expect(prismaMock.recurringTransaction.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'rec-1',
          user_id: 'u-1',
          is_active: true,
          next_due_date: baseItem.next_due_date,
        }),
      }),
    );
    expect(alertsMock.recalculateAndAlert).toHaveBeenCalledTimes(1);
  });

  it('blocks concurrent double-apply race condition when conditional updateMany returns count=0', async () => {
    prismaMock.recurringTransaction.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(service.apply('u-1', 'rec-1')).rejects.toThrow(ConflictException);
    expect(prismaMock.transaction.create).not.toHaveBeenCalled();
    expect(alertsMock.recalculateAndAlert).not.toHaveBeenCalled();
  });

  it('blocks applying paused recurring items, missing open period, and foreign ownership', async () => {
    prismaMock.recurringTransaction.findUnique.mockResolvedValueOnce({ ...baseItem, is_active: false });
    await expect(service.apply('u-1', 'rec-1')).rejects.toThrow(BadRequestException);

    prismaMock.recurringTransaction.findUnique.mockResolvedValueOnce(baseItem);
    prismaMock.budgetPeriod.findFirst.mockResolvedValueOnce(null);
    await expect(service.apply('u-1', 'rec-1')).rejects.toThrow(BadRequestException);

    prismaMock.recurringTransaction.findUnique.mockResolvedValueOnce({ ...baseItem, user_id: 'other' });
    await expect(service.findOne('u-1', 'rec-1')).rejects.toThrow(ForbiddenException);

    prismaMock.recurringTransaction.findUnique.mockResolvedValueOnce(null);
    await expect(service.remove('u-1', 'missing')).rejects.toThrow(NotFoundException);
  });

  it('validates CreateRecurringTransactionDto fields', async () => {
    const bad = plainToInstance(CreateRecurringTransactionDto, {
      category_id: 'bad-id',
      amount: -50,
      type: 'other',
      frequency: 'yearly',
      next_due_date: 'not-a-date',
    });
    expect((await validate(bad)).length).toBeGreaterThanOrEqual(4);
  });
});
