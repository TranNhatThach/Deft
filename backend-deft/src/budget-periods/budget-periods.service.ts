import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBudgetPeriodDto } from './dto/create-budget-period.dto';
import { UpdateBudgetPeriodDto } from './dto/update-budget-period.dto';
import { formatCurrency } from '../common/utils/currency.util';
import {
  computePeriodBurnMetrics,
  formatDateOnly,
  parseUtcDate,
} from '../common/utils/date.util';
import { resolveUserCurrency } from '../common/utils/user-prefs.util';
import { serializeCategory } from '../common/utils/serializers.util';
import { ActivityLogService } from '../activity/activity-log.service';

const WEEK_BUCKETS: ReadonlyArray<{ week: 1 | 2 | 3 | 4; label: string; day_range: string }> = [
  { week: 1, label: 'Tuần 1', day_range: '1–7' },
  { week: 2, label: 'Tuần 2', day_range: '8–14' },
  { week: 3, label: 'Tuần 3', day_range: '15–21' },
  { week: 4, label: 'Tuần 4', day_range: '22–cuối kỳ' },
];

@Injectable()
export class BudgetPeriodsService {
  constructor(
    private prisma: PrismaService,
    @Optional() private activityLog?: ActivityLogService,
  ) {}

  private async assertOwnedPeriod(userId: string, id: string) {
    const period = await this.prisma.budgetPeriod.findUnique({ where: { id } });
    if (!period) {
      throw new NotFoundException('Kỳ ngân sách không tồn tại');
    }
    if (period.user_id !== userId) {
      throw new ForbiddenException('Bạn không có quyền truy cập kỳ ngân sách này');
    }
    return period;
  }

  private serializePeriod(period: any, currency: string) {
    const totalLimit = Number(period.total_limit);
    return {
      ...period,
      total_limit: totalLimit,
      formatted_total_limit: formatCurrency(totalLimit, currency),
      start_date: formatDateOnly(period.start_date),
      end_date: formatDateOnly(period.end_date),
      created_at: period.created_at.toISOString(),
      ...(period.updated_at ? { updated_at: period.updated_at.toISOString() } : {}),
    };
  }

  async findAll(userId: string, userPrefs?: { currency?: string }) {
    const [periods, currency] = await Promise.all([
      this.prisma.budgetPeriod.findMany({
        where: { user_id: userId },
        orderBy: { start_date: 'desc' },
      }),
      resolveUserCurrency(this.prisma, userId, userPrefs),
    ]);
    return periods.map((p) => this.serializePeriod(p, currency));
  }

  async getCurrent(userId: string, userPrefs?: { currency?: string }) {
    const [current, currency] = await Promise.all([
      this.prisma.budgetPeriod.findFirst({
        where: { user_id: userId, status: 'open' },
        orderBy: { created_at: 'desc' },
      }),
      resolveUserCurrency(this.prisma, userId, userPrefs),
    ]);
    return current ? this.serializePeriod(current, currency) : null;
  }

  async findOne(userId: string, id: string, userPrefs?: { currency?: string }) {
    const [period, currency] = await Promise.all([
      this.assertOwnedPeriod(userId, id),
      resolveUserCurrency(this.prisma, userId, userPrefs),
    ]);
    return this.serializePeriod(period, currency);
  }

  async create(userId: string, dto: CreateBudgetPeriodDto, userPrefs?: { currency?: string }) {
    const startDate = parseUtcDate(dto.start_date, 'start_date');
    const endDate = parseUtcDate(dto.end_date, 'end_date');

    if (startDate >= endDate) {
      throw new BadRequestException('start_date phải trước end_date');
    }

    const currency = await resolveUserCurrency(this.prisma, userId, userPrefs);
    const period = await this.prisma.$transaction(async (tx) => {
      await tx.budgetPeriod.updateMany({
        where: { user_id: userId, status: 'open' },
        data: { status: 'closed' },
      });
      return tx.budgetPeriod.create({
        data: {
          user_id: userId,
          start_date: startDate,
          end_date: endDate,
          total_limit: dto.total_limit,
          status: 'open',
        },
      });
    });

    void this.activityLog?.record({
      userId,
      category: 'feature',
      action: 'period.created',
    });

    return this.serializePeriod(period, currency);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateBudgetPeriodDto,
    userPrefs?: { currency?: string },
  ) {
    const existing = await this.assertOwnedPeriod(userId, id);
    if (existing.status === 'closed') {
      throw new BadRequestException('Không thể chỉnh sửa kỳ ngân sách đã đóng');
    }

    const startDate = dto.start_date ? parseUtcDate(dto.start_date, 'start_date') : existing.start_date;
    const endDate = dto.end_date ? parseUtcDate(dto.end_date, 'end_date') : existing.end_date;

    if (startDate >= endDate) {
      throw new BadRequestException('start_date phải trước end_date');
    }

    const currency = await resolveUserCurrency(this.prisma, userId, userPrefs);
    const updated = await this.prisma.budgetPeriod.update({
      where: { id },
      data: {
        ...(dto.total_limit !== undefined && { total_limit: dto.total_limit }),
        ...(dto.start_date && { start_date: startDate }),
        ...(dto.end_date && { end_date: endDate }),
      },
    });

    return this.serializePeriod(updated, currency);
  }

  async closePeriod(userId: string, id: string, userPrefs?: { currency?: string }) {
    const period = await this.assertOwnedPeriod(userId, id);
    if (period.status === 'closed') {
      throw new BadRequestException('Kỳ ngân sách đã được đóng trước đó');
    }

    const currency = await resolveUserCurrency(this.prisma, userId, userPrefs);
    const updated = await this.prisma.budgetPeriod.update({
      where: { id },
      data: { status: 'closed' },
    });
    void this.activityLog?.record({
      userId,
      category: 'feature',
      action: 'period.closed',
    });
    return this.serializePeriod(updated, currency);
  }

  async remove(userId: string, id: string) {
    await this.assertOwnedPeriod(userId, id);
    await this.prisma.budgetPeriod.delete({ where: { id } });
  }

  async getBudgets(userId: string, periodId: string, userPrefs?: { currency?: string }) {
    await this.assertOwnedPeriod(userId, periodId);

    const [budgets, currency] = await Promise.all([
      this.prisma.budget.findMany({
        where: { budget_period_id: periodId },
        include: { category: true },
      }),
      resolveUserCurrency(this.prisma, userId, userPrefs),
    ]);

    return budgets.map((b) => {
      const limit = Number(b.limit_amount);
      const spent = Number(b.spent_amount);
      const remaining = limit - spent;
      return {
        id: b.id,
        budget_period_id: b.budget_period_id,
        category_id: b.category_id,
        limit_amount: limit,
        spent_amount: spent,
        percent_used: limit > 0 ? Math.round((spent / limit) * 100) : 0,
        remaining_amount: remaining,
        formatted_limit: formatCurrency(limit, currency),
        formatted_spent: formatCurrency(spent, currency),
        formatted_remaining: formatCurrency(remaining, currency),
        category: b.category ? serializeCategory(b.category) : undefined,
      };
    });
  }

  async getSummary(userId: string, periodId: string, userPrefs?: { currency?: string }) {
    const period = await this.assertOwnedPeriod(userId, periodId);

    const [currency, expenseSum, incomeSum, budgets] = await Promise.all([
      resolveUserCurrency(this.prisma, userId, userPrefs),
      this.prisma.transaction.aggregate({
        where: { user_id: userId, budget_period_id: periodId, type: 'expense' },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { user_id: userId, budget_period_id: periodId, type: 'income' },
        _sum: { amount: true },
      }),
      this.prisma.budget.findMany({
        where: { budget_period_id: periodId },
        include: { category: true },
      }),
    ]);

    const totalLimit = Number(period.total_limit);
    const totalSpent = Number(expenseSum._sum.amount || 0);
    const totalIncome = Number(incomeSum._sum.amount || 0);
    const remaining = totalLimit - totalSpent;
    const cashRemaining = totalIncome - totalSpent;
    const percentUsed = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
    const burnMetrics = computePeriodBurnMetrics(period.start_date, period.end_date, totalSpent, totalLimit);
    const daysLeft = burnMetrics.remainingDaysInPeriod;
    const safeToSpendPerDay =
      remaining > 0 ? Math.round((remaining / Math.max(1, daysLeft)) * 100) / 100 : 0;

    const byCategory = budgets.map((b) => {
      const limit = Number(b.limit_amount);
      const spent = Number(b.spent_amount);
      const catRemaining = limit - spent;
      const shareOfTotal = totalSpent > 0 ? Math.round((spent / totalSpent) * 1000) / 10 : 0;
      return {
        category_id: b.category_id,
        category_name: b.category?.name,
        category_icon: b.category?.icon ?? null,
        limit_amount: limit,
        spent_amount: spent,
        percent_used: limit > 0 ? Math.round((spent / limit) * 100) : 0,
        share_of_total_percent: shareOfTotal,
        remaining_amount: catRemaining,
        formatted_limit: formatCurrency(limit, currency),
        formatted_spent: formatCurrency(spent, currency),
        formatted_remaining: formatCurrency(catRemaining, currency),
      };
    });

    return {
      budget_period: this.serializePeriod(period, currency),
      total_limit: totalLimit,
      total_spent: totalSpent,
      total_income: totalIncome,
      cash_remaining: cashRemaining,
      remaining,
      percent_used: percentUsed,
      burn_rate_per_day: burnMetrics.burnRatePerDay,
      safe_to_spend_per_day: safeToSpendPerDay,
      days_left: daysLeft,
      forecast_days_left: burnMetrics.forecastDaysLeft,
      formatted_total_limit: formatCurrency(totalLimit, currency),
      formatted_total_spent: formatCurrency(totalSpent, currency),
      formatted_total_income: formatCurrency(totalIncome, currency),
      formatted_remaining: formatCurrency(remaining, currency),
      by_category: byCategory,
    };
  }

  async copyBudgetsFromPeriod(
    userId: string,
    targetPeriodId: string,
    sourcePeriodId: string,
    userPrefs?: { currency?: string },
  ) {
    if (targetPeriodId === sourcePeriodId) {
      throw new BadRequestException('Kỳ nguồn và kỳ đích phải khác nhau');
    }

    const [target, source] = await Promise.all([
      this.assertOwnedPeriod(userId, targetPeriodId),
      this.assertOwnedPeriod(userId, sourcePeriodId),
    ]);

    if (target.status === 'closed') {
      throw new BadRequestException('Không thể sao chép hạn mức vào kỳ đã đóng');
    }

    const sourceBudgets = await this.prisma.budget.findMany({
      where: { budget_period_id: source.id, category: { type: 'expense' } },
      select: { category_id: true, limit_amount: true },
    });

    if (sourceBudgets.length === 0) {
      throw new BadRequestException('Kỳ nguồn chưa có hạn mức danh mục nào để sao chép');
    }

    await this.prisma.$transaction(async (tx) => {
      const categoryIds = sourceBudgets.map((item) => item.category_id);
      const groupedSpent = await tx.transaction.groupBy({
        by: ['category_id'],
        where: {
          user_id: userId,
          budget_period_id: target.id,
          type: 'expense',
          category_id: { in: categoryIds },
        },
        _sum: { amount: true },
      });
      const spentByCategory = new Map<string, number>(
        groupedSpent.map((row) => [row.category_id, Number(row._sum.amount || 0)]),
      );

      for (const item of sourceBudgets) {
        const spent = spentByCategory.get(item.category_id) ?? 0;
        await tx.budget.upsert({
          where: {
            budget_period_id_category_id: {
              budget_period_id: target.id,
              category_id: item.category_id,
            },
          },
          update: { limit_amount: item.limit_amount, spent_amount: spent },
          create: {
            budget_period_id: target.id,
            category_id: item.category_id,
            limit_amount: item.limit_amount,
            spent_amount: spent,
          },
        });
      }
    });

    return this.getBudgets(userId, target.id, userPrefs);
  }

  async getWeeklyAnalytics(userId: string, periodId: string, userPrefs?: { currency?: string }) {
    const period = await this.assertOwnedPeriod(userId, periodId);

    const [currency, transactions] = await Promise.all([
      resolveUserCurrency(this.prisma, userId, userPrefs),
      this.prisma.transaction.findMany({
        where: { user_id: userId, budget_period_id: periodId },
        select: {
          amount: true,
          type: true,
          transaction_date: true,
          category_id: true,
          category: { select: { id: true, name: true, icon: true } },
        },
        orderBy: { transaction_date: 'asc' },
      }),
    ]);

    const buckets = this.aggregateWeeklyBuckets(transactions);
    const totalExpense = buckets.reduce((sum, w) => sum + w.total_expense, 0);
    const totalIncome = buckets.reduce((sum, w) => sum + w.total_income, 0);
    const totalLimit = Number(period.total_limit);
    const burnMetrics = computePeriodBurnMetrics(period.start_date, period.end_date, totalExpense, totalLimit);

    return {
      budget_period_id: periodId,
      currency,
      total_expense: totalExpense,
      total_income: totalIncome,
      average_weekly_expense: Math.round((totalExpense / 4) * 100) / 100,
      cash_remaining: totalIncome - totalExpense,
      burn_rate_per_day: burnMetrics.burnRatePerDay,
      forecast_days_left: burnMetrics.forecastDaysLeft,
      weeks: buckets,
    };
  }

  private aggregateWeeklyBuckets(transactions: Array<{
    amount: unknown;
    type: 'expense' | 'income';
    transaction_date: Date;
    category_id: string;
    category?: { id: string; name: string; icon?: string | null } | null;
  }>) {
    const categoryMaps = WEEK_BUCKETS.map(() => new Map<string, {
      category_id: string;
      category_name: string;
      category_icon: string | null;
      amount: number;
    }>());
    const totals = WEEK_BUCKETS.map(() => ({ expense: 0, income: 0 }));

    for (const tx of transactions) {
      const day = tx.transaction_date.getUTCDate();
      const idx = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : 3;
      const amount = Number(tx.amount);

      if (tx.type === 'income') {
        totals[idx].income += amount;
        continue;
      }

      totals[idx].expense += amount;
      const map = categoryMaps[idx];
      const existing = map.get(tx.category_id);
      if (existing) {
        existing.amount += amount;
      } else {
        map.set(tx.category_id, {
          category_id: tx.category_id,
          category_name: tx.category?.name || 'Khác',
          category_icon: tx.category?.icon ?? null,
          amount,
        });
      }
    }

    return WEEK_BUCKETS.map((meta, idx) => {
      const totalExpense = totals[idx].expense;
      const slices = Array.from(categoryMaps[idx].values())
        .sort((a, b) => b.amount - a.amount)
        .map((slice) => ({
          ...slice,
          share_percent: totalExpense > 0 ? Math.round((slice.amount / totalExpense) * 1000) / 10 : 0,
        }));

      return {
        ...meta,
        total_expense: totalExpense,
        total_income: totals[idx].income,
        by_category: slices,
      };
    });
  }
}
