import {
  API_PATHS,
  CreateRecurringTransactionDto,
  RecurringTransaction,
  Transaction,
  UpdateRecurringTransactionDto,
} from '../../../../shared/types';
import { apiClient } from '../apiClient';

export async function listRecurring(): Promise<RecurringTransaction[]> {
  const res = await apiClient.get<RecurringTransaction[]>(API_PATHS.RECURRING_TRANSACTIONS.BASE);
  return res.data;
}

export async function createRecurring(
  dto: CreateRecurringTransactionDto,
): Promise<RecurringTransaction> {
  const res = await apiClient.post<RecurringTransaction>(
    API_PATHS.RECURRING_TRANSACTIONS.BASE,
    dto,
  );
  return res.data;
}

export async function updateRecurring(
  id: string,
  dto: UpdateRecurringTransactionDto,
): Promise<RecurringTransaction> {
  const res = await apiClient.patch<RecurringTransaction>(
    API_PATHS.RECURRING_TRANSACTIONS.BY_ID(id),
    dto,
  );
  return res.data;
}

export async function applyRecurring(
  id: string,
): Promise<{ transaction: Transaction; recurring: RecurringTransaction }> {
  const res = await apiClient.post<{
    transaction: Transaction;
    recurring: RecurringTransaction;
  }>(API_PATHS.RECURRING_TRANSACTIONS.APPLY(id));
  return res.data;
}

export async function deleteRecurring(id: string): Promise<void> {
  await apiClient.delete(API_PATHS.RECURRING_TRANSACTIONS.BY_ID(id));
}
