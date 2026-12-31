import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { SavingsGoalsService } from './savings-goals.service';
import { PrismaService } from '../prisma/prisma.service';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';
import { CreateSavingsGoalDto } from './dto/create-savings-goal.dto';
import { TopUpSavingsGoalDto } from './dto/top-up-savings-goal.dto';
import { WithdrawSavingsGoalDto } from './dto/withdraw-savings-goal.dto';
import { MAX_FINANCIAL_AMOUNT } from '../common/constants';

describe('SavingsGoalsService', () => {
  let service: SavingsGoalsService;
  let prismaMock: any;
  let alertsMock: any;

  const baseGoal = {
    id: 'sg-1',
    user_id: 'u-1',
    name: 'Quỹ khẩn cấp',
    target_amount: 10000000,
    saved_amount: 2500000,
    deadline: new Date('2027-06-30T00:00:00.000Z'),
    created_at: new Date(),
    updated_at: new Date(),
  };

  beforeEach(async () => {
    prismaMock = {
      $transaction: jest.fn(async (fn: any) => fn(prismaMock)),
      user: { findUnique: jest.fn().mockResolvedValue({ currency: 'VND', notifications_enabled: true }) },
      savingsGoal: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
      },
      category: { findUnique: jest.fn() },
      budgetPeriod: { findFirst: jest.fn() },
      transaction: { create: jest.fn() },
    };
    alertsMock = { recalculateAndAlert: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SavingsGoalsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: BudgetAlertsService, useValue: alertsMock },
      ],
    }).compile();
    service = module.get<SavingsGoalsService>(SavingsGoalsService);
  });

  it('creates goal and computes formatted progress metrics on topUp (happy path)', async () => {
    prismaMock.savingsGoal.findUnique.mockResolvedValue(baseGoal);
    prismaMock.savingsGoal.update.mockResolvedValue({ ...baseGoal, saved_amount: 5000000 });

    const topped = await service.topUp('u-1', 'sg-1', { amount: 2500000 });
    expect(topped.saved_amount).toBe(5000000);
    expect(topped.remaining_amount).toBe(5000000);
    expect(topped.progress_percent).toBe(50);
    expect(topped.formatted_saved).toBe('5.000.000 đ');
  });

  it('topUp with record_transaction creates expense atomically and recalculates alerts', async () => {
    prismaMock.savingsGoal.findUnique.mockResolvedValue(baseGoal);
    prismaMock.savingsGoal.update.mockResolvedValue({ ...baseGoal, saved_amount: 3000000 });
    prismaMock.category.findUnique.mockResolvedValue({ id: 'cat-exp', user_id: 'u-1', type: 'expense' });
    prismaMock.budgetPeriod.findFirst.mockResolvedValue({ id: 'bp-1' });

    await service.topUp('u-1', 'sg-1', {
      amount: 500000,
      record_transaction: true,
      category_id: 'cat-exp',
    });

    expect(prismaMock.transaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: 'expense', amount: 500000, budget_period_id: 'bp-1' }),
      }),
    );
    expect(alertsMock.recalculateAndAlert).toHaveBeenCalledTimes(1);
  });

  it('withdraw decrements atomically and blocks insufficient balance', async () => {
    prismaMock.savingsGoal.findUnique
      .mockResolvedValueOnce(baseGoal)
      .mockResolvedValueOnce({ ...baseGoal, saved_amount: 1500000 });
    prismaMock.savingsGoal.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.category.findUnique.mockResolvedValue({ id: 'cat-inc', user_id: 'u-1', type: 'income' });
    prismaMock.budgetPeriod.findFirst.mockResolvedValue({ id: 'bp-1' });

    const res = await service.withdraw('u-1', 'sg-1', {
      amount: 1000000,
      record_transaction: true,
      category_id: 'cat-inc',
    });
    expect(res.saved_amount).toBe(1500000);
    expect(prismaMock.transaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: 'income', amount: 1000000 }),
      }),
    );

    prismaMock.savingsGoal.findUnique.mockResolvedValueOnce(baseGoal);
    prismaMock.savingsGoal.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(service.withdraw('u-1', 'sg-1', { amount: 99999999 })).rejects.toThrow(BadRequestException);
  });

  it('allows clearing deadline with null on update', async () => {
    prismaMock.savingsGoal.findUnique.mockResolvedValue(baseGoal);
    prismaMock.savingsGoal.update.mockResolvedValue({ ...baseGoal, deadline: null });
    const updated = await service.update('u-1', 'sg-1', { deadline: null });
    expect(updated.deadline).toBeNull();
  });

  it('blocks topUp overflow past MAX_FINANCIAL_AMOUNT', async () => {
    prismaMock.savingsGoal.findUnique.mockResolvedValue({
      ...baseGoal,
      saved_amount: MAX_FINANCIAL_AMOUNT - 10,
    });
    await expect(service.topUp('u-1', 'sg-1', { amount: 100 })).rejects.toThrow(BadRequestException);
  });

  it('enforces 404/403 ownership and rejects invalid DTO amounts', async () => {
    prismaMock.savingsGoal.findUnique.mockResolvedValue(null);
    await expect(service.findOne('u-1', 'missing')).rejects.toThrow(NotFoundException);

    prismaMock.savingsGoal.findUnique.mockResolvedValue({ ...baseGoal, user_id: 'other-user' });
    await expect(service.topUp('u-1', 'sg-1', { amount: 1000 })).rejects.toThrow(ForbiddenException);
    await expect(service.withdraw('u-1', 'sg-1', { amount: 1000 })).rejects.toThrow(ForbiddenException);
    await expect(service.remove('u-1', 'sg-1')).rejects.toThrow(ForbiddenException);

    const badGoal = plainToInstance(CreateSavingsGoalDto, { name: ' ', target_amount: 0 });
    expect((await validate(badGoal)).length).toBeGreaterThanOrEqual(2);

    const badTopUp = plainToInstance(TopUpSavingsGoalDto, { amount: -500 });
    expect((await validate(badTopUp)).length).toBeGreaterThan(0);

    const badWithdraw = plainToInstance(WithdrawSavingsGoalDto, { amount: 0 });
    expect((await validate(badWithdraw)).length).toBeGreaterThan(0);
  });
});
