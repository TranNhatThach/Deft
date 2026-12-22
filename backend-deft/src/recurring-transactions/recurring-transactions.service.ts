import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';
import { CreateRecurringTransactionDto } from './dto/create-recurring-transaction.dto';
import { UpdateRecurringTransactionDto } from './dto/update-recurring-transaction.dto';
import { formatSignedCurrency } from '../common/utils/currency.util';
import { formatDateOnly, parseUtcDate, toUtcDateOnly } from '../common/utils/date.util';

export function advanceRecurringDate(
  date: Date,
  frequency: 'daily' | 'weekly' | 'monthly',
): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  if (frequency === 'daily') {
    return new Date(Date.UTC(year, month, day + 1));
  }
  if (frequency === 'weekly') {
    return new Date(Date.UTC(year, month, day + 7));
  }
  const targetMonth = month + 1;
  const targetYear = year + Math.floor(targetMonth / 12);
  const normalizedMonth = targetMonth % 12;
  const lastDayOfTarget = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  return new Date(Date.UTC(targetYear, normalizedMonth, Math.min(day, lastDayOfTarget)));
}

@Injectable()
export class RecurringTransactionsService {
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

  private serialize(item: any, currency: string) {
    const amount = Number(item.amount);
    return {
      id: item.id,
      user_id: item.user_id,
      category_id: item.category_id,
      amount,
      formatted_amount: formatSignedCurrency(amount, item.type, currency),
      type: item.type,
      note: item.note ?? null,
      frequency: item.frequency,
      next_due_date: formatDateOnly(item.next_due_date),
      is_active: item.is_active,
      last_applied_at: item.last_applied_at ? item.last_applied_at.toISOString() : null,
      created_at: item.created_at.toISOString(),
      updated_at: item.updated_at.toISOString(),
      category: item.category
        ? {
            ...item.category,
            created_at: item.category.created_at.toISOString(),
            updated_at: item.category.updated_at.toISOString(),
          }
        : undefined,
    };
  }

  private async assertOwned(userId: string, id: string, db: any = this.prisma) {
    const existing = await db.recurringTransaction.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!existing) {
      throw new NotFoundException('Giao dịch định kỳ không tồn tại');
    }
    if (existing.user_id !== userId) {
      throw new ForbiddenException('Bạn không có quyền truy cập giao dịch định kỳ này');
    }
    return existing;
  }

  private async findOpenPeriodForDate(
    tx: Prisma.TransactionClient,
    userId: string,
    txDate: Date,
  ) {
    const dateOnly = toUtcDateOnly(txDate);
    return tx.budgetPeriod.findFirst({
      where: {
        user_id: userId,
        status: 'open',
        start_date: { lte: dateOnly },
        end_date: { gte: dateOnly },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async findAll(userId: string) {
    const [items, prefs] = await Promise.all([
      this.prisma.recurringTransaction.findMany({
        where: { user_id: userId },
        include: { category: true },
        orderBy: [{ is_active: 'desc' }, { next_due_date: 'asc' }, { created_at: 'desc' }],
      }),
      this.getUserPreferences(userId),
    ]);
    return items.map((item) => this.serialize(item, prefs.currency));
  }

  async findOne(userId: string, id: string) {
    const [item, prefs] = await Promise.all([
      this.assertOwned(userId, id),
      this.getUserPreferences(userId),
    ]);
    return this.serialize(item, prefs.currency);
  }

  async create(userId: string, dto: CreateRecurringTransactionDto) {
    const prefs = await this.getUserPreferences(userId);
    const nextDue = parseUtcDate(dto.next_due_date, 'next_due_date');

    const category = await this.prisma.category.findUnique({
      where: { id: dto.category_id },
    });
    if (!category || category.user_id !== userId) {
      throw new NotFoundException('Danh mục không tồn tại');
    }
    if (category.type !== dto.type) {
      throw new BadRequestException('Loại danh mục không khớp với loại giao dịch');
    }

    const created = await this.prisma.recurringTransaction.create({
      data: {
        user_id: userId,
        category_id: dto.category_id,
        amount: dto.amount,
        type: dto.type,
        note: dto.note?.trim() || null,
        frequency: dto.frequency,
        next_due_date: nextDue,
        is_active: true,
      },
      include: { category: true },
    });

    return this.serialize(created, prefs.currency);
  }

  async update(userId: string, id: string, dto: UpdateRecurringTransactionDto) {
    const prefs = await this.getUserPreferences(userId);
    const existing = await this.assertOwned(userId, id);

    const nextType = dto.type ?? existing.type;
    const nextCategoryId = dto.category_id ?? existing.category_id;

    if (dto.category_id !== undefined || dto.type !== undefined) {
      const category = await this.prisma.category.findUnique({
        where: { id: nextCategoryId },
      });
      if (!category || category.user_id !== userId) {
        throw new NotFoundException('Danh mục không tồn tại');
      }
      if (category.type !== nextType) {
        throw new BadRequestException('Loại danh mục không khớp với loại giao dịch');
      }
    }

    const updated = await this.prisma.recurringTransaction.update({
      where: { id },
      data: {
        ...(dto.category_id !== undefined && { category_id: dto.category_id }),
        ...(dto.amount !== undefined && { amount: dto.amount }),
        ...(dto.type !== undefined && { type: dto.type }),
        ...(dto.note !== undefined && { note: dto.note?.trim() || null }),
        ...(dto.frequency !== undefined && { frequency: dto.frequency }),
        ...(dto.next_due_date !== undefined && {
          next_due_date: parseUtcDate(dto.next_due_date, 'next_due_date'),
        }),
        ...(dto.is_active !== undefined && { is_active: dto.is_active }),
      },
      include: { category: true },
    });

    return this.serialize(updated, prefs.currency);
  }

  async remove(userId: string, id: string) {
    await this.assertOwned(userId, id);
    await this.prisma.recurringTransaction.delete({ where: { id } });
  }

  async apply(userId: string, id: string) {
    const prefs = await this.getUserPreferences(userId);

    const result = await this.prisma.$transaction(async (tx) => {
      const existing = await this.assertOwned(userId, id, tx);
      if (!existing.is_active) {
        throw new BadRequestException('Giao dịch định kỳ này đang tạm dừng');
      }
      if (!existing.category || existing.category.user_id !== userId) {
        throw new NotFoundException('Danh mục không tồn tại');
      }
      if (existing.category.type !== existing.type) {
        throw new BadRequestException('Loại danh mục không khớp với loại giao dịch');
      }

      const txDate = toUtcDateOnly(existing.next_due_date);
      const activePeriod = await this.findOpenPeriodForDate(tx, userId, txDate);
      if (existing.type === 'expense' && !activePeriod) {
        throw new BadRequestException(
          'Không có kỳ ngân sách đang mở cho ngày đến hạn của giao dịch định kỳ này',
        );
      }

      const nextDueDate = advanceRecurringDate(txDate, existing.frequency);
      const appliedAt = new Date();
      // Atomic optimistic claim prevents double-applying on concurrent requests
      const claimed = await tx.recurringTransaction.updateMany({
        where: {
          id,
          user_id: userId,
          is_active: true,
          next_due_date: existing.next_due_date,
        },
        data: {
          next_due_date: nextDueDate,
          last_applied_at: appliedAt,
        },
      });
      if (claimed.count !== 1) {
        throw new ConflictException(
          'Giao dịch định kỳ này vừa được ghi nhận, vui lòng tải lại',
        );
      }

      const transaction = await tx.transaction.create({
        data: {
          user_id: userId,
          category_id: existing.category_id,
          budget_period_id: activePeriod?.id ?? null,
          amount: existing.amount,
          type: existing.type,
          note: existing.note?.trim() || `[Định kỳ] ${existing.category.name}`,
          transaction_date: txDate,
        },
        include: { category: true },
      });

      if (existing.type === 'expense' && activePeriod) {
        await this.budgetAlerts.recalculateAndAlert(tx, {
          userId,
          periodId: activePeriod.id,
          categoryId: existing.category_id,
          referenceDate: txDate,
          currency: prefs.currency,
          notificationsEnabled: prefs.notificationsEnabled,
        });
      }

      const recurring = {
        ...existing,
        next_due_date: nextDueDate,
        last_applied_at: appliedAt,
      };

      return { transaction, recurring };
    });

    const numAmount = Number(result.transaction.amount);
    return {
      transaction: {
        ...result.transaction,
        amount: numAmount,
        formatted_amount: formatSignedCurrency(numAmount, result.transaction.type, prefs.currency),
        currency: prefs.currency,
        transaction_date: result.transaction.transaction_date.toISOString(),
        created_at: result.transaction.created_at.toISOString(),
        updated_at: result.transaction.updated_at.toISOString(),
        category: result.transaction.category
          ? {
              ...result.transaction.category,
              created_at: result.transaction.category.created_at.toISOString(),
              updated_at: result.transaction.category.updated_at.toISOString(),
            }
          : undefined,
      },
      recurring: this.serialize(result.recurring, prefs.currency),
    };
  }
}
