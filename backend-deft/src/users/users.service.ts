import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { formatDateOnly } from '../common/utils/date.util';
import { serializeUser } from '../common/utils/serializers.util';
import { ActivityLogService } from '../activity/activity-log.service';

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  display_name: true,
  currency: true,
  notifications_enabled: true,
  ui_preferences: true,
  consent_accepted_at: true,
  privacy_policy_version: true,
  created_at: true,
  updated_at: true,
};

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    @Optional() private activityLog?: ActivityLogService,
  ) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });

    if (!user) {
      throw new NotFoundException('Người dùng không tồn tại');
    }

    return serializeUser(user, this.configService);
  }

  async updateMe(userId: string, dto: UpdateUserDto) {
    let mergedPrefs: Prisma.InputJsonValue | typeof Prisma.DbNull | undefined = undefined;
    if (dto.ui_preferences === null) {
      mergedPrefs = Prisma.DbNull;
    } else if (dto.ui_preferences !== undefined) {
      const current = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { ui_preferences: true },
      });
      const existingObj =
        current?.ui_preferences && typeof current.ui_preferences === 'object' && !Array.isArray(current.ui_preferences)
          ? (current.ui_preferences as Record<string, unknown>)
          : {};
      mergedPrefs = {
        ...existingObj,
        ...dto.ui_preferences,
      } as Prisma.InputJsonValue;
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.display_name !== undefined && { display_name: dto.display_name.trim() }),
        ...(dto.currency !== undefined && { currency: dto.currency }),
        ...(dto.notifications_enabled !== undefined && {
          notifications_enabled: dto.notifications_enabled,
        }),
        ...(mergedPrefs !== undefined && { ui_preferences: mergedPrefs }),
      },
      select: SAFE_USER_SELECT,
    });

    if (
      dto.ui_preferences &&
      typeof dto.ui_preferences === 'object' &&
      (dto.ui_preferences.packSelection !== undefined || dto.ui_preferences.theme !== undefined)
    ) {
      void this.activityLog?.record({
        userId,
        category: 'feature',
        action: 'theme.updated',
        metadata: {
          ...(typeof dto.ui_preferences.packSelection === 'string'
            ? { pack_id: dto.ui_preferences.packSelection }
            : {}),
          ...(typeof dto.ui_preferences.theme === 'string'
            ? { theme: dto.ui_preferences.theme }
            : {}),
        },
      });
    }

    return serializeUser(updated, this.configService);
  }

  async deleteMe(userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });
      if (!existing) {
        throw new NotFoundException('Người dùng không tồn tại');
      }

      // Delete dependent records explicitly in FK-safe order to avoid ON DELETE RESTRICT on categories
      await tx.transaction.deleteMany({ where: { user_id: userId } });
      await tx.recurringTransaction.deleteMany({ where: { user_id: userId } });
      await tx.alertLog.deleteMany({ where: { budget_period: { user_id: userId } } });
      await tx.budget.deleteMany({ where: { budget_period: { user_id: userId } } });
      await tx.budgetPeriod.deleteMany({ where: { user_id: userId } });
      await tx.category.deleteMany({ where: { user_id: userId } });
      await tx.savingsGoal.deleteMany({ where: { user_id: userId } });
      await tx.notification.deleteMany({ where: { user_id: userId } });
      await tx.feedback.deleteMany({ where: { user_id: userId } });
      if ((tx as any).activityLog) {
        await (tx as any).activityLog.deleteMany({ where: { user_id: userId } });
      }
      await tx.passwordResetToken.deleteMany({ where: { user_id: userId } });
      await tx.refreshToken.deleteMany({ where: { user_id: userId } });
      await tx.user.delete({ where: { id: userId } });
    });

    void this.activityLog?.record({
      userId: null,
      category: 'auth',
      action: 'user.account_deleted',
    });
  }

  async exportMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });

    if (!user) {
      throw new NotFoundException('Người dùng không tồn tại');
    }

    const [categories, budgetPeriods, budgets, transactions, recurringTransactions, savingsGoals, notifications, feedbacks] =
      await Promise.all([
        this.prisma.category.findMany({ where: { user_id: userId }, orderBy: { created_at: 'asc' } }),
        this.prisma.budgetPeriod.findMany({ where: { user_id: userId }, orderBy: { start_date: 'desc' } }),
        this.prisma.budget.findMany({
          where: { budget_period: { user_id: userId } },
          orderBy: { created_at: 'asc' },
        }),
        this.prisma.transaction.findMany({
          where: { user_id: userId },
          orderBy: { transaction_date: 'desc' },
        }),
        this.prisma.recurringTransaction.findMany({
          where: { user_id: userId },
          orderBy: { created_at: 'asc' },
        }),
        this.prisma.savingsGoal.findMany({ where: { user_id: userId }, orderBy: { created_at: 'asc' } }),
        this.prisma.notification.findMany({ where: { user_id: userId }, orderBy: { created_at: 'desc' } }),
        this.prisma.feedback.findMany({ where: { user_id: userId }, orderBy: { created_at: 'desc' } }),
      ]);

    void this.activityLog?.record({
      userId,
      category: 'auth',
      action: 'user.data_exported',
    });

    return {
      exported_at: new Date().toISOString(),
      user: serializeUser(user, this.configService),
      categories: categories.map((c) => ({
        ...c,
        created_at: c.created_at.toISOString(),
        updated_at: c.updated_at.toISOString(),
      })),
      budget_periods: budgetPeriods.map((p) => ({
        ...p,
        total_limit: Number(p.total_limit),
        start_date: formatDateOnly(p.start_date),
        end_date: formatDateOnly(p.end_date),
        created_at: p.created_at.toISOString(),
        updated_at: p.updated_at.toISOString(),
      })),
      budgets: budgets.map((b) => {
        const limit = Number(b.limit_amount);
        const spent = Number(b.spent_amount);
        return {
          ...b,
          limit_amount: limit,
          spent_amount: spent,
          remaining_amount: limit - spent,
          percent_used: limit > 0 ? Math.round((spent / limit) * 100) : 0,
          created_at: b.created_at.toISOString(),
          updated_at: b.updated_at.toISOString(),
        };
      }),
      transactions: transactions.map((t) => ({
        ...t,
        amount: Number(t.amount),
        transaction_date: t.transaction_date.toISOString(),
        created_at: t.created_at.toISOString(),
        updated_at: t.updated_at.toISOString(),
      })),
      recurring_transactions: recurringTransactions.map((r) => ({
        ...r,
        amount: Number(r.amount),
        next_due_date: formatDateOnly(r.next_due_date),
        last_applied_at: r.last_applied_at ? r.last_applied_at.toISOString() : null,
        created_at: r.created_at.toISOString(),
        updated_at: r.updated_at.toISOString(),
      })),
      savings_goals: savingsGoals.map((g) => {
        const target = Number(g.target_amount);
        const saved = Number(g.saved_amount);
        return {
          ...g,
          target_amount: target,
          saved_amount: saved,
          remaining_amount: Math.max(0, target - saved),
          progress_percent: target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0,
          deadline: g.deadline ? formatDateOnly(g.deadline) : null,
          created_at: g.created_at.toISOString(),
          updated_at: g.updated_at.toISOString(),
        };
      }),
      notifications: notifications.map((n) => ({
        ...n,
        created_at: n.created_at.toISOString(),
      })),
      feedbacks: feedbacks.map((f) => ({
        ...f,
        created_at: f.created_at.toISOString(),
        updated_at: f.updated_at.toISOString(),
      })),
    };
  }
}
