import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';
import { UpsertBudgetDto } from './dto/upsert-budget.dto';
import { UpdateBudgetDto } from './dto/update-budget.dto';
import { CreateBudgetDto } from './dto/create-budget.dto';
import { formatCurrency } from '../common/utils/currency.util';

@Injectable()
export class BudgetsService {
  constructor(
    private prisma: PrismaService,
    private budgetAlerts: BudgetAlertsService,
  ) {}

  private async getUserPreferences(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { currency: true, notifications_enabled: true },
    });
    return {
      currency: user?.currency || 'VND',
      notificationsEnabled: user?.notifications_enabled ?? true,
    };
  }

  private serializeBudget(budget: any, currency: string) {
    const limit = Number(budget.limit_amount);
    const spent = Number(budget.spent_amount);
    const remaining = limit - spent;
    return {
      id: budget.id,
      budget_period_id: budget.budget_period_id,
      category_id: budget.category_id,
      limit_amount: limit,
      spent_amount: spent,
      percent_used: limit > 0 ? Math.round((spent / limit) * 100) : 0,
      remaining_amount: remaining,
      formatted_limit: formatCurrency(limit, currency),
      formatted_spent: formatCurrency(spent, currency),
      formatted_remaining: formatCurrency(remaining, currency),
      ...(budget.created_at ? { created_at: budget.created_at.toISOString() } : {}),
      ...(budget.updated_at ? { updated_at: budget.updated_at.toISOString() } : {}),
      category: budget.category
        ? {
            ...budget.category,
            created_at: budget.category.created_at.toISOString(),
            updated_at: budget.category.updated_at.toISOString(),
          }
        : undefined,
    };
  }

  async findOne(userId: string, id: string) {
    const [budget, prefs] = await Promise.all([
      this.prisma.budget.findUnique({
        where: { id },
        include: { budget_period: true, category: true },
      }),
      this.getUserPreferences(userId),
    ]);

    if (!budget) {
      throw new NotFoundException('Ngân sách không tồn tại');
    }
    if (budget.budget_period.user_id !== userId) {
      throw new ForbiddenException('Bạn không có quyền truy cập ngân sách này');
    }

    return this.serializeBudget(budget, prefs.currency);
  }

  async createBudget(userId: string, dto: CreateBudgetDto) {
    return this.upsertBudget(userId, dto.budget_period_id, {
      category_id: dto.category_id,
      limit_amount: dto.limit_amount,
    });
  }

  async upsertBudget(userId: string, periodId: string, dto: UpsertBudgetDto) {
    const [period, category, prefs] = await Promise.all([
      this.prisma.budgetPeriod.findUnique({ where: { id: periodId } }),
      this.prisma.category.findUnique({ where: { id: dto.category_id } }),
      this.getUserPreferences(userId),
    ]);

    if (!period) {
      throw new NotFoundException('Kỳ ngân sách không tồn tại');
    }
    if (period.user_id !== userId) {
      throw new ForbiddenException('Bạn không có quyền quản lý kỳ ngân sách này');
    }
    if (period.status === 'closed') {
      throw new BadRequestException('Không thể phân bổ ngân sách cho kỳ đã đóng');
    }
    if (!category || category.user_id !== userId) {
      throw new NotFoundException('Danh mục không tồn tại hoặc không thuộc quyền quản lý');
    }
    if (category.type !== 'expense') {
      throw new BadRequestException('Chỉ có thể phân bổ ngân sách cho danh mục chi tiêu (expense)');
    }

    const budget = await this.prisma.$transaction(async (tx) => {
      const spentResult = await tx.transaction.aggregate({
        where: {
          budget_period_id: periodId,
          category_id: dto.category_id,
          type: 'expense',
        },
        _sum: { amount: true },
      });
      const currentSpent = Number(spentResult._sum.amount || 0);

      const saved = await tx.budget.upsert({
        where: {
          budget_period_id_category_id: {
            budget_period_id: periodId,
            category_id: dto.category_id,
          },
        },
        update: {
          limit_amount: dto.limit_amount,
          spent_amount: currentSpent,
        },
        create: {
          budget_period_id: periodId,
          category_id: dto.category_id,
          limit_amount: dto.limit_amount,
          spent_amount: currentSpent,
        },
        include: { category: true },
      });

      await this.budgetAlerts.recalculateAndAlert(tx, {
        userId,
        periodId,
        categoryId: dto.category_id,
        currency: prefs.currency,
        notificationsEnabled: prefs.notificationsEnabled,
      });

      return saved;
    });

    return this.serializeBudget(budget, prefs.currency);
  }

  async updateBudget(userId: string, id: string, dto: UpdateBudgetDto) {
    const [budget, prefs] = await Promise.all([
      this.prisma.budget.findUnique({
        where: { id },
        include: { budget_period: true, category: true },
      }),
      this.getUserPreferences(userId),
    ]);

    if (!budget) {
      throw new NotFoundException('Ngân sách không tồn tại');
    }
    if (budget.budget_period.user_id !== userId) {
      throw new ForbiddenException('Bạn không có quyền chỉnh sửa ngân sách này');
    }
    if (budget.budget_period.status === 'closed') {
      throw new BadRequestException('Không thể chỉnh sửa ngân sách của kỳ đã đóng');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.budget.update({
        where: { id },
        data: { limit_amount: dto.limit_amount },
        include: { category: true },
      });

      await this.budgetAlerts.recalculateAndAlert(tx, {
        userId,
        periodId: budget.budget_period_id,
        categoryId: budget.category_id,
        currency: prefs.currency,
        notificationsEnabled: prefs.notificationsEnabled,
      });

      return saved;
    });

    return this.serializeBudget(updated, prefs.currency);
  }

  async remove(userId: string, id: string) {
    const budget = await this.prisma.budget.findUnique({
      where: { id },
      include: { budget_period: true },
    });

    if (!budget) {
      throw new NotFoundException('Ngân sách không tồn tại');
    }
    if (budget.budget_period.user_id !== userId) {
      throw new ForbiddenException('Bạn không có quyền xoá ngân sách này');
    }
    if (budget.budget_period.status === 'closed') {
      throw new BadRequestException('Không thể xoá ngân sách của kỳ đã đóng');
    }

    await this.prisma.budget.delete({ where: { id } });
  }
}
