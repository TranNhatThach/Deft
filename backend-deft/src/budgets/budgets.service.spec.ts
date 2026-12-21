import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { BudgetsService } from './budgets.service';
import { PrismaService } from '../prisma/prisma.service';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';
import { CreateBudgetDto } from './dto/create-budget.dto';
import { UpsertBudgetDto } from './dto/upsert-budget.dto';

describe('BudgetsService', () => {
  let service: BudgetsService;
  let prismaMock: any;
  let alertsMock: any;

  beforeEach(async () => {
    prismaMock = {
      $transaction: jest.fn(async (fn: any) => fn(prismaMock)),
      user: { findUnique: jest.fn().mockResolvedValue({ currency: 'VND', notifications_enabled: true }) },
      budgetPeriod: { findUnique: jest.fn() },
      category: { findUnique: jest.fn() },
      transaction: { aggregate: jest.fn().mockResolvedValue({ _sum: { amount: 2500000 } }) },
      budget: {
        findUnique: jest.fn(),
        upsert: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    alertsMock = { recalculateAndAlert: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BudgetsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: BudgetAlertsService, useValue: alertsMock },
      ],
    }).compile();

    service = module.get<BudgetsService>(BudgetsService);
  });

  it('upserts budget for open period and triggers threshold re-check (happy path)', async () => {
    prismaMock.budgetPeriod.findUnique.mockResolvedValue({ id: 'bp-1', user_id: 'user-1', status: 'open' });
    prismaMock.category.findUnique.mockResolvedValue({ id: 'c-1', user_id: 'user-1', type: 'expense' });
    prismaMock.budget.upsert.mockResolvedValue({
      id: 'b-1',
      budget_period_id: 'bp-1',
      category_id: 'c-1',
      limit_amount: 5000000,
      spent_amount: 2500000,
      category: { id: 'c-1', name: 'Ăn uống', created_at: new Date(), updated_at: new Date() },
    });

    const res = await service.upsertBudget('user-1', 'bp-1', { category_id: 'c-1', limit_amount: 5000000 });
    expect(res.percent_used).toBe(50);
    expect(alertsMock.recalculateAndAlert).toHaveBeenCalled();
  });

  it('rejects allocating budgets to closed periods or income categories', async () => {
    prismaMock.budgetPeriod.findUnique.mockResolvedValue({ id: 'bp-1', user_id: 'user-1', status: 'closed' });
    prismaMock.category.findUnique.mockResolvedValue({ id: 'c-1', user_id: 'user-1', type: 'expense' });
    await expect(
      service.upsertBudget('user-1', 'bp-1', { category_id: 'c-1', limit_amount: 5000000 }),
    ).rejects.toThrow(BadRequestException);

    prismaMock.budgetPeriod.findUnique.mockResolvedValue({ id: 'bp-1', user_id: 'user-1', status: 'open' });
    prismaMock.category.findUnique.mockResolvedValue({ id: 'c-inc', user_id: 'user-1', type: 'income' });
    await expect(
      service.upsertBudget('user-1', 'bp-1', { category_id: 'c-inc', limit_amount: 5000000 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects update and delete on closed period or another user budget', async () => {
    prismaMock.budget.findUnique.mockResolvedValue({
      id: 'b-1',
      budget_period: { user_id: 'user-1', status: 'closed' },
    });
    await expect(service.updateBudget('user-1', 'b-1', { limit_amount: 1000 })).rejects.toThrow(BadRequestException);
    await expect(service.remove('user-1', 'b-1')).rejects.toThrow(BadRequestException);

    prismaMock.budget.findUnique.mockResolvedValue({
      id: 'b-1',
      budget_period: { user_id: 'other-user', status: 'open' },
    });
    await expect(service.findOne('user-1', 'b-1')).rejects.toThrow(ForbiddenException);

    prismaMock.budget.findUnique.mockResolvedValue(null);
    await expect(service.findOne('user-1', 'missing')).rejects.toThrow(NotFoundException);
  });

  it('re-checks thresholds on updateBudget and rejects overflow DTO values', async () => {
    prismaMock.budget.findUnique.mockResolvedValue({
      id: 'b-1',
      budget_period_id: 'bp-1',
      category_id: 'c-1',
      budget_period: { user_id: 'user-1', status: 'open' },
    });
    prismaMock.budget.update.mockResolvedValue({
      id: 'b-1',
      budget_period_id: 'bp-1',
      category_id: 'c-1',
      limit_amount: 2000000,
      spent_amount: 1800000,
    });
    await service.updateBudget('user-1', 'b-1', { limit_amount: 2000000 });
    expect(alertsMock.recalculateAndAlert).toHaveBeenCalled();

    const overflow = plainToInstance(CreateBudgetDto, {
      budget_period_id: '550e8400-e29b-41d4-a716-446655440000',
      category_id: '550e8400-e29b-41d4-a716-446655440001',
      limit_amount: 1000000000000,
    });
    expect((await validate(overflow)).length).toBeGreaterThan(0);

    const neg = plainToInstance(UpsertBudgetDto, {
      category_id: '550e8400-e29b-41d4-a716-446655440001',
      limit_amount: -1,
    });
    expect((await validate(neg)).length).toBeGreaterThan(0);
  });
});
