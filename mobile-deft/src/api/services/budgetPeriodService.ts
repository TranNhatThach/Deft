import {
  API_PATHS,
  Budget,
  BudgetPeriod,
  BudgetPeriodSummaryResponse,
  BudgetPeriodWeeklyAnalyticsResponse,
  CreateBudgetPeriodDto,
  UpdateBudgetPeriodDto,
  UpsertBudgetDto,
} from '../../../../shared/types';
import { apiClient } from '../apiClient';
import {
  DashboardSummary,
  emptyDashboardSummary,
  mapBudgetToBudgetRow,
  mapSummaryResponse,
} from '../mappers';

export async function listPeriods(): Promise<BudgetPeriod[]> {
  const res = await apiClient.get<BudgetPeriod[]>(API_PATHS.BUDGET_PERIODS.BASE);
  return res.data;
}

export async function getCurrentPeriod(): Promise<BudgetPeriod | null> {
  const res = await apiClient.get<BudgetPeriod | null>(API_PATHS.BUDGET_PERIODS.CURRENT);
  return res.data;
}

export async function copyBudgetsFromPeriod(
  targetPeriodId: string,
  sourcePeriodId: string,
): Promise<Budget[]> {
  const res = await apiClient.post<Budget[]>(
    API_PATHS.BUDGET_PERIODS.COPY_BUDGETS(targetPeriodId),
    { source_period_id: sourcePeriodId },
  );
  return res.data;
}

export async function getPeriodSummary(periodId: string): Promise<BudgetPeriodSummaryResponse> {
  const res = await apiClient.get<BudgetPeriodSummaryResponse>(
    API_PATHS.BUDGET_PERIODS.SUMMARY(periodId),
  );
  return res.data;
}

export async function getWeeklyAnalytics(
  periodId: string,
): Promise<BudgetPeriodWeeklyAnalyticsResponse> {
  const res = await apiClient.get<BudgetPeriodWeeklyAnalyticsResponse>(
    API_PATHS.BUDGET_PERIODS.WEEKLY_ANALYTICS(periodId),
  );
  return res.data;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const current = await getCurrentPeriod();
  if (!current?.id) return emptyDashboardSummary();
  const summary = await getPeriodSummary(current.id);
  return mapSummaryResponse(summary);
}

export async function getPeriodBudgets(periodId: string): Promise<Budget[]> {
  const res = await apiClient.get<Budget[]>(API_PATHS.BUDGET_PERIODS.BUDGETS(periodId));
  return res.data;
}

export async function createPeriod(dto: CreateBudgetPeriodDto): Promise<BudgetPeriod> {
  const res = await apiClient.post<BudgetPeriod>(API_PATHS.BUDGET_PERIODS.BASE, dto);
  return res.data;
}

export async function closePeriod(periodId: string): Promise<BudgetPeriod> {
  const res = await apiClient.patch<BudgetPeriod>(API_PATHS.BUDGET_PERIODS.CLOSE(periodId));
  return res.data;
}

export async function updatePeriod(
  periodId: string,
  dto: UpdateBudgetPeriodDto,
): Promise<BudgetPeriod> {
  const res = await apiClient.patch<BudgetPeriod>(API_PATHS.BUDGET_PERIODS.BY_ID(periodId), dto);
  return res.data;
}

export async function deletePeriod(periodId: string): Promise<void> {
  await apiClient.delete(API_PATHS.BUDGET_PERIODS.BY_ID(periodId));
}

export async function upsertCategoryBudget(
  periodId: string,
  dto: UpsertBudgetDto,
): Promise<Budget> {
  const res = await apiClient.post<Budget>(API_PATHS.BUDGET_PERIODS.BUDGETS(periodId), dto);
  return res.data;
}

export async function deleteCategoryBudget(budgetId: string): Promise<void> {
  await apiClient.delete(API_PATHS.BUDGETS.BY_ID(budgetId));
}

export async function getBudgetScreenData(): Promise<{
  period: BudgetPeriod | null;
  budgets: ReturnType<typeof mapBudgetToBudgetRow>[];
}> {
  const period = await getCurrentPeriod();
  if (!period?.id) return { period: null, budgets: [] };
  const budgets = (await getPeriodBudgets(period.id)).map(mapBudgetToBudgetRow);
  return { period, budgets };
}
