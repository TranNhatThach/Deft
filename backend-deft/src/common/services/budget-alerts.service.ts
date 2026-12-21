import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { BUDGET_THRESHOLDS } from '../constants';
import { formatCurrency } from '../utils/currency.util';
import { computePeriodBurnMetrics } from '../utils/date.util';

type AlertScope = {
  periodId: string;
  categoryId: string | null;
  categoryName?: string;
  limit: number;
  spent: number;
  daysPassed: number;
  burnRatePerDay: number;
  forecastDaysLeft: number | null;
  remainingDaysInPeriod: number;
  currency: string;
};

@Injectable()
export class BudgetAlertsService {
  async recalculateAndAlert(
    tx: Prisma.TransactionClient,
    params: {
      userId: string;
      periodId: string;
      categoryId: string;
      referenceDate?: Date;
      currency: string;
      notificationsEnabled: boolean;
    },
  ): Promise<void> {
    const { userId, periodId, categoryId, currency, notificationsEnabled } = params;
    const referenceDate = params.referenceDate || new Date();

    const period = await tx.budgetPeriod.findUnique({ where: { id: periodId } });
    if (!period) return;

    const [catSpentSum, budget, periodSpentSum] = await Promise.all([
      tx.transaction.aggregate({
        where: { budget_period_id: periodId, category_id: categoryId, type: 'expense' },
        _sum: { amount: true },
      }),
      tx.budget.findUnique({
        where: { budget_period_id_category_id: { budget_period_id: periodId, category_id: categoryId } },
        include: { category: true },
      }),
      tx.transaction.aggregate({
        where: { budget_period_id: periodId, type: 'expense' },
        _sum: { amount: true },
      }),
    ]);

    const newCatSpent = Number(catSpentSum._sum.amount || 0);
    if (budget) {
      await tx.budget.update({
        where: { id: budget.id },
        data: { spent_amount: newCatSpent },
      });
    }

    if (!notificationsEnabled) return;

    const existingLogs = await tx.alertLog.findMany({
      where: {
        budget_period_id: periodId,
        OR: [{ category_id: categoryId }, { category_id: null }],
      },
      select: { category_id: true, threshold: true },
    });
    const loggedKeys = new Set(existingLogs.map((l) => `${l.category_id ?? 'TOTAL'}:${l.threshold}`));

    const periodLimit = Number(period.total_limit);
    const newPeriodSpent = Number(periodSpentSum._sum.amount || 0);

    if (budget && Number(budget.limit_amount) > 0) {
      const catLimit = Number(budget.limit_amount);
      const metrics = computePeriodBurnMetrics(period.start_date, period.end_date, newCatSpent, catLimit, referenceDate);
      await this.emitThresholds(tx, userId, loggedKeys, {
        periodId,
        categoryId,
        categoryName: budget.category?.name || 'Danh mục',
        limit: catLimit,
        spent: newCatSpent,
        ...metrics,
        currency,
      });
    }

    if (periodLimit > 0) {
      const metrics = computePeriodBurnMetrics(period.start_date, period.end_date, newPeriodSpent, periodLimit, referenceDate);
      await this.emitThresholds(tx, userId, loggedKeys, {
        periodId,
        categoryId: null,
        limit: periodLimit,
        spent: newPeriodSpent,
        ...metrics,
        currency,
      });
    }
  }

  private async emitThresholds(
    tx: Prisma.TransactionClient,
    userId: string,
    loggedKeys: Set<string>,
    scope: AlertScope,
  ): Promise<void> {
    const percent = (scope.spent / scope.limit) * 100;
    const keyPrefix = scope.categoryId ?? 'TOTAL';

    for (const threshold of BUDGET_THRESHOLDS) {
      if (percent < threshold) continue;
      if (loggedKeys.has(`${keyPrefix}:${threshold}`)) continue;

      const inserted = await this.insertAlertLogSafely(tx, scope.periodId, scope.categoryId, threshold);
      if (!inserted) continue;

      loggedKeys.add(`${keyPrefix}:${threshold}`);
      const { title, message } = this.buildAlertCopy(scope, threshold, percent);

      await tx.notification.create({
        data: {
          user_id: userId,
          type: 'threshold_alert',
          title,
          message,
          metadata: {
            ...(scope.categoryId ? { category_id: scope.categoryId, category_name: scope.categoryName } : {}),
            threshold,
            percent: Math.round(percent),
            budget_period_id: scope.periodId,
            total_spent: scope.spent,
            total_limit: scope.limit,
            remaining: Math.max(0, scope.limit - scope.spent),
            days_passed: scope.daysPassed,
            burn_rate_per_day: scope.burnRatePerDay,
            forecast_days_left: scope.forecastDaysLeft ?? null,
            period_days_left: scope.remainingDaysInPeriod,
          },
        },
      });
    }
  }

  private async insertAlertLogSafely(
    tx: Prisma.TransactionClient,
    periodId: string,
    categoryId: string | null,
    threshold: number,
  ): Promise<boolean> {
    try {
      const result = await tx.alertLog.createMany({
        data: [{ budget_period_id: periodId, category_id: categoryId, threshold }],
        skipDuplicates: true,
      });
      return result.count === 1;
    } catch (err) {
      if ((err as { code?: string })?.code === 'P2002') {
        return false;
      }
      throw err;
    }
  }

  private buildAlertCopy(scope: AlertScope, threshold: number, percent: number): { title: string; message: string } {
    const remaining = Math.max(0, scope.limit - scope.spent);
    const spentFmt = formatCurrency(scope.spent, scope.currency);
    const limitFmt = formatCurrency(scope.limit, scope.currency);
    const remainFmt = formatCurrency(remaining, scope.currency);
    const burnFmt = formatCurrency(scope.burnRatePerDay, scope.currency);
    const forecastDays = scope.forecastDaysLeft ?? 0;
    const pctText = percent.toFixed(0);

    if (scope.categoryId) {
      const name = scope.categoryName || 'Danh mục';
      if (threshold === 50) {
        return {
          title: `Cảnh báo 50%: ${name}`,
          message: `Danh mục ${name} đã đạt ${pctText}% hạn mức (${spentFmt} / ${limitFmt}).`,
        };
      }
      if (threshold === 70) {
        return {
          title: `Cảnh báo 70%: ${name} đang chi tiêu nhanh`,
          message: `Danh mục ${name} đã đạt ${pctText}% hạn mức (${spentFmt} / ${limitFmt}). Tốc độ chi tiêu: ${burnFmt}/ngày. Dự báo sẽ cạn hạn mức trong ${forecastDays} ngày tới.`,
        };
      }
      if (threshold === 80) {
        return {
          title: `Cảnh báo nghiêm trọng 80%: ${name}`,
          message: `Danh mục ${name} đã đạt ${pctText}% hạn mức (${spentFmt} / ${limitFmt}). Còn lại: ${remainFmt}.`,
        };
      }
      return {
        title: `Vượt ngân sách: ${name}`,
        message: `Danh mục ${name} đã vượt hạn mức (${spentFmt} / ${limitFmt})!`,
      };
    }

    if (threshold === 50) {
      return {
        title: 'Cảnh báo 50% ngân sách',
        message: `Tổng chi tiêu đã đạt ${pctText}% ngân sách (${spentFmt} / ${limitFmt}). Tốc độ chi tiêu: ${burnFmt}/ngày. Hãy chú ý duy trì tốc độ chi tiêu hợp lý.`,
      };
    }
    if (threshold === 70) {
      return {
        title: 'Cảnh báo 70% ngân sách: Đang chi tiêu nhanh',
        message: `Tổng chi tiêu đã đạt ${pctText}% ngân sách (${spentFmt} / ${limitFmt}). Tốc độ chi tiêu trung bình: ${burnFmt}/ngày. Dự báo ngân sách sẽ cạn tiền trong khoảng ${forecastDays} ngày tới (kỳ còn ${scope.remainingDaysInPeriod} ngày).`,
      };
    }
    if (threshold === 80) {
      return {
        title: 'Cảnh báo nghiêm trọng: Đạt 80% ngân sách',
        message: `Tổng chi tiêu đã đạt ${pctText}% ngân sách (${spentFmt} / ${limitFmt}). Bạn chỉ còn lại ${remainFmt} cho ${scope.remainingDaysInPeriod} ngày còn lại của kỳ.`,
      };
    }
    return {
      title: 'Vượt ngân sách tổng kỳ',
      message: `Tổng chi tiêu (${spentFmt}) đã vượt toàn bộ hạn mức kỳ (${limitFmt})!`,
    };
  }
}
