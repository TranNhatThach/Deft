import { Prisma } from '@prisma/client';
import { toUtcDateOnly } from './date.util';

export async function findOpenPeriodForDate(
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
