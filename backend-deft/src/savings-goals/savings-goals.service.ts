import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';
import { CreateSavingsGoalDto } from './dto/create-savings-goal.dto';
import { UpdateSavingsGoalDto } from './dto/update-savings-goal.dto';
import { TopUpSavingsGoalDto } from './dto/top-up-savings-goal.dto';
import { WithdrawSavingsGoalDto } from './dto/withdraw-savings-goal.dto';
import { formatCurrency } from '../common/utils/currency.util';
import { formatDateOnly, parseUtcDate, toUtcDateOnly } from '../common/utils/date.util';
import { MAX_FINANCIAL_AMOUNT } from '../common/constants';
import {
  resolveUserCurrency,
  resolveUserPreferences,
  UserPreferences,
} from '../common/utils/user-prefs.util';
import { findOpenPeriodForDate } from '../common/utils/budget-period.util';
import { ActivityLogService } from '../activity/activity-log.service';

@Injectable()
export class SavingsGoalsService {
  constructor(
    private prisma: PrismaService,
    private budgetAlerts: BudgetAlertsService,
    @Optional() private activityLog?: ActivityLogService,
  ) {}

  private serializeGoal(goal: any, currency: string) {
    const target = Number(goal.target_amount);
    const saved = Number(goal.saved_amount);
    const remaining = Math.max(0, target - saved);
    const progress = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;

    return {
      id: goal.id,
      user_id: goal.user_id,
      name: goal.name,
      target_amount: target,
      saved_amount: saved,
      progress_percent: progress,
      remaining_amount: remaining,
      deadline: goal.deadline ? formatDateOnly(goal.deadline) : null,
      formatted_target: formatCurrency(target, currency),
      formatted_saved: formatCurrency(saved, currency),
      formatted_remaining: formatCurrency(remaining, currency),
      created_at: goal.created_at.toISOString(),
      updated_at: goal.updated_at.toISOString(),
    };
  }

  private async assertOwnedGoal(userId: string, id: string, db: any = this.prisma) {
    const goal = await db.savingsGoal.findUnique({ where: { id } });
    if (!goal) {
      throw new NotFoundException('Mục tiêu tiết kiệm không tồn tại');
    }
    if (goal.user_id !== userId) {
      throw new ForbiddenException('Bạn không có quyền truy cập mục tiêu tiết kiệm này');
    }
    return goal;
  }

  private async recordGoalTransaction(
    tx: Prisma.TransactionClient,
    params: {
      userId: string;
      goalName: string;
      amount: number;
      type: 'expense' | 'income';
      categoryId?: string;
      currency: string;
      notificationsEnabled: boolean;
    },
  ) {
    if (!params.categoryId) {
      throw new BadRequestException('Vui lòng chọn danh mục khi ghi nhận giao dịch đồng thời');
    }

    const category = await tx.category.findUnique({ where: { id: params.categoryId } });
    if (!category || category.user_id !== params.userId) {
      throw new NotFoundException('Danh mục không tồn tại');
    }
    if (category.type !== params.type) {
      throw new BadRequestException(
        params.type === 'expense'
          ? 'Danh mục phải thuộc loại chi tiêu (expense) khi nạp mục tiêu'
          : 'Danh mục phải thuộc loại thu nhập (income) khi rút mục tiêu',
      );
    }

    const today = toUtcDateOnly(new Date());
    const activePeriod = await findOpenPeriodForDate(tx, params.userId, today);
    if (params.type === 'expense' && !activePeriod) {
      throw new BadRequestException('Không có kỳ ngân sách đang mở để ghi nhận giao dịch nạp mục tiêu');
    }

    await tx.transaction.create({
      data: {
        user_id: params.userId,
        category_id: params.categoryId,
        budget_period_id: activePeriod?.id ?? null,
        amount: params.amount,
        type: params.type,
        note:
          params.type === 'expense'
            ? `Nạp mục tiêu: ${params.goalName}`
            : `Rút từ mục tiêu: ${params.goalName}`,
        transaction_date: today,
      },
    });

    if (params.type === 'expense' && activePeriod) {
      await this.budgetAlerts.recalculateAndAlert(tx, {
        userId: params.userId,
        periodId: activePeriod.id,
        categoryId: params.categoryId,
        referenceDate: today,
        currency: params.currency,
        notificationsEnabled: params.notificationsEnabled,
      });
    }
  }

  async findAll(userId: string, userPrefs?: Partial<UserPreferences>) {
    const [goals, currency] = await Promise.all([
      this.prisma.savingsGoal.findMany({
        where: { user_id: userId },
        orderBy: { created_at: 'desc' },
      }),
      resolveUserCurrency(this.prisma, userId, userPrefs),
    ]);
    return goals.map((g) => this.serializeGoal(g, currency));
  }

  async findOne(userId: string, id: string, userPrefs?: Partial<UserPreferences>) {
    const [goal, currency] = await Promise.all([
      this.assertOwnedGoal(userId, id),
      resolveUserCurrency(this.prisma, userId, userPrefs),
    ]);
    return this.serializeGoal(goal, currency);
  }

  async create(
    userId: string,
    dto: CreateSavingsGoalDto,
    userPrefs?: Partial<UserPreferences>,
  ) {
    const currency = await resolveUserCurrency(this.prisma, userId, userPrefs);
    const deadline = dto.deadline ? parseUtcDate(dto.deadline, 'deadline') : null;

    const goal = await this.prisma.savingsGoal.create({
      data: {
        user_id: userId,
        name: dto.name.trim(),
        target_amount: dto.target_amount,
        saved_amount: 0,
        deadline,
      },
    });
    void this.activityLog?.record({
      userId,
      category: 'feature',
      action: 'goal.created',
      metadata: { has_deadline: Boolean(dto.deadline) },
    });
    return this.serializeGoal(goal, currency);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateSavingsGoalDto,
    userPrefs?: Partial<UserPreferences>,
  ) {
    await this.assertOwnedGoal(userId, id);
    const currency = await resolveUserCurrency(this.prisma, userId, userPrefs);

    let deadlinePatch: Date | null | undefined = undefined;
    if (dto.deadline === null) {
      deadlinePatch = null;
    } else if (dto.deadline !== undefined) {
      deadlinePatch = parseUtcDate(dto.deadline, 'deadline');
    }

    const updated = await this.prisma.savingsGoal.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.target_amount !== undefined && { target_amount: dto.target_amount }),
        ...(deadlinePatch !== undefined && { deadline: deadlinePatch }),
      },
    });
    return this.serializeGoal(updated, currency);
  }

  async topUp(
    userId: string,
    id: string,
    dto: TopUpSavingsGoalDto,
    userPrefs?: Partial<UserPreferences>,
  ) {
    const prefs = await resolveUserPreferences(this.prisma, userId, userPrefs);

    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await this.assertOwnedGoal(userId, id, tx);
      if (Number(existing.saved_amount) + dto.amount > MAX_FINANCIAL_AMOUNT) {
        throw new BadRequestException('Số tiền tích lũy vượt quá giới hạn tối đa cho phép');
      }

      const saved = await tx.savingsGoal.update({
        where: { id },
        data: { saved_amount: { increment: dto.amount } },
      });

      if (dto.record_transaction) {
        await this.recordGoalTransaction(tx, {
          userId,
          goalName: existing.name,
          amount: dto.amount,
          type: 'expense',
          categoryId: dto.category_id,
          currency: prefs.currency,
          notificationsEnabled: prefs.notificationsEnabled,
        });
      }

      return saved;
    });

    return this.serializeGoal(updated, prefs.currency);
  }

  async withdraw(
    userId: string,
    id: string,
    dto: WithdrawSavingsGoalDto,
    userPrefs?: Partial<UserPreferences>,
  ) {
    const prefs = await resolveUserPreferences(this.prisma, userId, userPrefs);

    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await this.assertOwnedGoal(userId, id, tx);

      const decremented = await tx.savingsGoal.updateMany({
        where: {
          id,
          user_id: userId,
          saved_amount: { gte: dto.amount },
        },
        data: { saved_amount: { decrement: dto.amount } },
      });

      if (decremented.count === 0) {
        throw new BadRequestException('Số tiền rút vượt quá số dư hiện có của mục tiêu');
      }

      if (dto.record_transaction) {
        await this.recordGoalTransaction(tx, {
          userId,
          goalName: existing.name,
          amount: dto.amount,
          type: 'income',
          categoryId: dto.category_id,
          currency: prefs.currency,
          notificationsEnabled: prefs.notificationsEnabled,
        });
      }

      const refreshed = await tx.savingsGoal.findUnique({ where: { id } });
      if (!refreshed) {
        throw new NotFoundException('Mục tiêu tiết kiệm không tồn tại');
      }
      return refreshed;
    });

    return this.serializeGoal(updated, prefs.currency);
  }

  async remove(userId: string, id: string) {
    await this.assertOwnedGoal(userId, id);
    await this.prisma.savingsGoal.delete({ where: { id } });
  }
}
