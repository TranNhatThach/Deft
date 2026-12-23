import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';
import { formatSignedCurrency } from '../common/utils/currency.util';
import { parseUtcDate, parseUtcDateEnd, toUtcDateOnly } from '../common/utils/date.util';

@Injectable()
export class TransactionsService {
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

  private serializeTransaction(t: any, currency: string, hasReceiptOverride?: boolean) {
    const numAmount = Number(t.amount);
    const hasReceipt =
      hasReceiptOverride !== undefined ? hasReceiptOverride : Boolean(t.receipt_image);
    return {
      ...t,
      amount: numAmount,
      has_receipt: hasReceipt,
      formatted_amount: formatSignedCurrency(numAmount, t.type, currency),
      currency,
      transaction_date: t.transaction_date.toISOString(),
      created_at: t.created_at ? t.created_at.toISOString() : new Date().toISOString(),
      updated_at: t.updated_at ? t.updated_at.toISOString() : new Date().toISOString(),
      category: t.category
        ? {
            ...t.category,
            created_at: t.category.created_at ? t.category.created_at.toISOString() : new Date().toISOString(),
            updated_at: t.category.updated_at ? t.category.updated_at.toISOString() : new Date().toISOString(),
          }
        : undefined,
    };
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

  async findAll(userId: string, query: QueryTransactionsDto) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const skip = (page - 1) * limit;

    const where: any = { user_id: userId };
    if (query.type) where.type = query.type;
    if (query.category_id) where.category_id = query.category_id;
    if (query.budget_period_id) where.budget_period_id = query.budget_period_id;

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { note: { contains: term, mode: 'insensitive' } },
        { category: { name: { contains: term, mode: 'insensitive' } } },
      ];
    }

    if (query.from || query.to) {
      where.transaction_date = {};
      if (query.from) where.transaction_date.gte = parseUtcDate(query.from, 'from');
      if (query.to) where.transaction_date.lte = parseUtcDateEnd(query.to, 'to');
    }

    if (query.min_amount !== undefined || query.max_amount !== undefined) {
      where.amount = {};
      if (query.min_amount !== undefined) where.amount.gte = query.min_amount;
      if (query.max_amount !== undefined) where.amount.lte = query.max_amount;
    }

    const orderBy: Prisma.TransactionOrderByWithRelationInput[] =
      query.sort === 'date_asc'
        ? [{ transaction_date: 'asc' }, { created_at: 'asc' }]
        : query.sort === 'amount_desc'
          ? [{ amount: 'desc' }, { transaction_date: 'desc' }]
          : query.sort === 'amount_asc'
            ? [{ amount: 'asc' }, { transaction_date: 'desc' }]
            : [{ transaction_date: 'desc' }, { created_at: 'desc' }];

    const [transactions, total, prefs] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        // Omit large base64 receipt_image blobs on list queries (fetched lazily via GET /transactions/:id)
        select: {
          id: true,
          user_id: true,
          category_id: true,
          budget_period_id: true,
          amount: true,
          type: true,
          note: true,
          transaction_date: true,
          created_at: true,
          updated_at: true,
          category: true,
        },
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
      this.getUserPreferences(userId),
    ]);

    let receiptIds = new Set<string>();
    if (transactions.length > 0) {
      const withReceipts = await this.prisma.transaction.findMany({
        where: {
          user_id: userId,
          id: { in: transactions.map((t) => t.id) },
          receipt_image: { not: null },
        },
        select: { id: true },
      });
      receiptIds = new Set(withReceipts.map((row) => row.id));
    }

    return {
      data: transactions.map((t) =>
        this.serializeTransaction(t, prefs.currency, receiptIds.has(t.id)),
      ),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(userId: string, id: string, expectedType?: 'expense' | 'income') {
    const [transaction, prefs] = await Promise.all([
      this.prisma.transaction.findUnique({
        where: { id },
        include: { category: true, budget_period: true },
      }),
      this.getUserPreferences(userId),
    ]);

    if (!transaction) {
      throw new NotFoundException('Giao dịch không tồn tại');
    }
    if (transaction.user_id !== userId) {
      throw new ForbiddenException('Bạn không có quyền xem giao dịch này');
    }
    if (expectedType && transaction.type !== expectedType) {
      throw new BadRequestException('Bản ghi này không phải là khoản thu nhập');
    }

    return this.serializeTransaction(transaction, prefs.currency);
  }

  async create(userId: string, dto: CreateTransactionDto) {
    const txDate = parseUtcDate(dto.transaction_date, 'transaction_date');
    const prefs = await this.getUserPreferences(userId);

    const created = await this.prisma.$transaction(async (tx) => {
      const [activePeriod, category] = await Promise.all([
        this.findOpenPeriodForDate(tx, userId, txDate),
        tx.category.findUnique({ where: { id: dto.category_id } }),
      ]);

      if (dto.type === 'expense' && !activePeriod) {
        throw new BadRequestException('Không có kỳ ngân sách phù hợp cho ngày giao dịch này');
      }
      if (!category || category.user_id !== userId) {
        throw new NotFoundException('Danh mục không tồn tại');
      }
      if (category.type !== dto.type) {
        throw new BadRequestException('Loại danh mục không khớp với loại giao dịch');
      }

      const transaction = await tx.transaction.create({
        data: {
          user_id: userId,
          category_id: dto.category_id,
          budget_period_id: activePeriod?.id || null,
          amount: dto.amount,
          type: dto.type,
          note: dto.note ?? null,
          receipt_image: dto.receipt_image ?? null,
          transaction_date: txDate,
        },
        include: { category: true },
      });

      if (dto.type === 'expense' && activePeriod) {
        await this.budgetAlerts.recalculateAndAlert(tx, {
          userId,
          periodId: activePeriod.id,
          categoryId: dto.category_id,
          referenceDate: txDate,
          currency: prefs.currency,
          notificationsEnabled: prefs.notificationsEnabled,
        });
      }

      return transaction;
    });

    return this.serializeTransaction(created, prefs.currency);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateTransactionDto,
    expectedType?: 'expense' | 'income',
  ) {
    const prefs = await this.getUserPreferences(userId);

    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findUnique({
        where: { id },
        include: { budget_period: { select: { status: true } } },
      });
      if (!existing) {
        throw new NotFoundException('Giao dịch không tồn tại');
      }
      if (existing.user_id !== userId) {
        throw new ForbiddenException('Bạn không có quyền sửa giao dịch này');
      }
      if (existing.budget_period?.status === 'closed') {
        throw new BadRequestException('Không thể sửa giao dịch thuộc kỳ ngân sách đã đóng');
      }
      if (expectedType && existing.type !== expectedType) {
        throw new BadRequestException('Bản ghi này không phải là khoản thu nhập');
      }

      const nextType = dto.type ?? existing.type;
      const nextCategoryId = dto.category_id ?? existing.category_id;
      const nextDate = dto.transaction_date
        ? parseUtcDate(dto.transaction_date, 'transaction_date')
        : existing.transaction_date;

      const category = await tx.category.findUnique({ where: { id: nextCategoryId } });
      if (!category || category.user_id !== userId) {
        throw new NotFoundException('Danh mục không tồn tại');
      }
      if (category.type !== nextType) {
        throw new BadRequestException('Loại danh mục không khớp với loại giao dịch');
      }

      const needsReassignment =
        Boolean(dto.transaction_date) ||
        nextType !== existing.type ||
        (nextType === 'expense' && !existing.budget_period_id);

      let nextPeriodId = existing.budget_period_id;
      if (needsReassignment) {
        const matchedPeriod = await this.findOpenPeriodForDate(tx, userId, nextDate);
        if (nextType === 'expense' && !matchedPeriod) {
          throw new BadRequestException('Không có kỳ ngân sách phù hợp cho ngày giao dịch này');
        }
        nextPeriodId = matchedPeriod?.id ?? null;
      }

      const saved = await tx.transaction.update({
        where: { id },
        data: {
          ...(dto.category_id !== undefined && { category_id: dto.category_id }),
          ...(dto.amount !== undefined && { amount: dto.amount }),
          ...(dto.type !== undefined && { type: dto.type }),
          ...(dto.note !== undefined && { note: dto.note }),
          ...(dto.receipt_image !== undefined && { receipt_image: dto.receipt_image }),
          ...(dto.transaction_date !== undefined && { transaction_date: nextDate }),
          ...(needsReassignment && { budget_period_id: nextPeriodId }),
        },
        include: { category: true },
      });

      const affected = new Map<string, { periodId: string; categoryId: string; refDate: Date }>();
      if (existing.budget_period_id && existing.type === 'expense') {
        affected.set(`${existing.budget_period_id}:${existing.category_id}`, {
          periodId: existing.budget_period_id,
          categoryId: existing.category_id,
          refDate: existing.transaction_date,
        });
      }
      if (nextPeriodId && nextType === 'expense') {
        affected.set(`${nextPeriodId}:${nextCategoryId}`, {
          periodId: nextPeriodId,
          categoryId: nextCategoryId,
          refDate: nextDate,
        });
      }

      for (const target of affected.values()) {
        await this.budgetAlerts.recalculateAndAlert(tx, {
          userId,
          periodId: target.periodId,
          categoryId: target.categoryId,
          referenceDate: target.refDate,
          currency: prefs.currency,
          notificationsEnabled: prefs.notificationsEnabled,
        });
      }

      return saved;
    });

    return this.serializeTransaction(updated, prefs.currency);
  }

  async remove(userId: string, id: string, expectedType?: 'expense' | 'income') {
    const prefs = await this.getUserPreferences(userId);

    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findUnique({
        where: { id },
        include: { budget_period: { select: { status: true } } },
      });
      if (!existing) {
        throw new NotFoundException('Giao dịch không tồn tại');
      }
      if (existing.user_id !== userId) {
        throw new ForbiddenException('Bạn không có quyền xoá giao dịch này');
      }
      if (existing.budget_period?.status === 'closed') {
        throw new BadRequestException('Không thể xoá giao dịch thuộc kỳ ngân sách đã đóng');
      }
      if (expectedType && existing.type !== expectedType) {
        throw new BadRequestException('Bản ghi này không phải là khoản thu nhập');
      }

      await tx.transaction.delete({ where: { id } });

      if (existing.budget_period_id && existing.type === 'expense') {
        await this.budgetAlerts.recalculateAndAlert(tx, {
          userId,
          periodId: existing.budget_period_id,
          categoryId: existing.category_id,
          referenceDate: existing.transaction_date,
          currency: prefs.currency,
          notificationsEnabled: prefs.notificationsEnabled,
        });
      }
    });
  }
}
