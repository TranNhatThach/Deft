import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BUDGET_COLORS,
  type BudgetPeriodSummaryResponse,
  type BudgetPeriodWeeklyAnalyticsResponse,
  type Transaction,
  type WrappedPosterVariant,
} from '@shared/types';
import { budgetPeriodsApi, transactionsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { computeSandboxForecast, getPeriodDaysInfo } from '@/utils/analytics';
import {
  extractApiError,
  formatCurrency,
  formatPercent,
  getPeriodRangeLabel,
} from '@/utils/format';
import { Icon } from '@/components/Icon';
import { KpiSkeletonStrip, Skeleton } from '@/components/Skeleton';
import { EmptyState, ErrorBanner } from '@/components/StateViews';
import { CreatePeriodModal } from '@/components/modals/CreatePeriodModal';
import { WrappedBanner } from '@/components/wrapped/WrappedBanner';
import { Badge, BudgetProgressBar, Button, Card, MoneyAmount, TransactionItem } from '@/components/ui';

const WeeklyStackedChart = lazy(() => import('@/components/WeeklyStackedChart'));
const CategoryDonutChart = lazy(() => import('@/components/CategoryDonutChart'));
const WrappedModal = lazy(() =>
  import('@/components/wrapped/WrappedModal').then((m) => ({ default: m.WrappedModal })),
);

export const AnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const {
    periods,
    currentPeriod,
    selectedPeriodId,
    setSelectedPeriodId,
    loadingWorkspace,
    workspaceRevision,
    refreshWorkspace,
    openDrawer,
  } = useWorkspace();
  const navigate = useNavigate();
  const currency = user?.currency ?? 'VND';

  const [summary, setSummary] = useState<BudgetPeriodSummaryResponse | null>(null);
  const [prevSummary, setPrevSummary] = useState<BudgetPeriodSummaryResponse | null>(null);
  const [weekly, setWeekly] = useState<BudgetPeriodWeeklyAnalyticsResponse | null>(null);
  const [periodExpenses, setPeriodExpenses] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [simulatedDay, setSimulatedDay] = useState<number | null>(null);
  const [createPeriodOpen, setCreatePeriodOpen] = useState<boolean>(false);
  const [wrappedOpen, setWrappedOpen] = useState<boolean>(false);
  const [wrappedVariant, setWrappedVariant] = useState<WrappedPosterVariant | undefined>(undefined);

  const previousPeriod = useMemo(() => {
    const idx = periods.findIndex((p) => p.id === selectedPeriodId);
    if (idx === -1) return null;
    return periods[idx + 1] ?? null;
  }, [periods, selectedPeriodId]);

  const loadAnalytics = useCallback(async (periodId: string, prevId: string | null) => {
    setLoading(true);
    setError('');
    try {
      const [summaryRes, weeklyRes, txnRes, prevRes] = await Promise.allSettled([
        budgetPeriodsApi.getSummary(periodId),
        budgetPeriodsApi.getWeeklyAnalytics(periodId),
        transactionsApi.list({
          budget_period_id: periodId,
          type: 'expense',
          sort: 'amount_desc',
          page: 1,
          limit: 5,
        }),
        prevId ? budgetPeriodsApi.getSummary(prevId) : Promise.resolve(null),
      ]);

      if (summaryRes.status === 'fulfilled') {
        setSummary(summaryRes.value);
      } else {
        setSummary(null);
        setError(extractApiError(summaryRes.reason, 'Không thể tải dữ liệu phân tích.'));
      }

      if (weeklyRes.status === 'fulfilled') {
        setWeekly(weeklyRes.value);
      } else {
        setWeekly(null);
      }

      if (txnRes.status === 'fulfilled') {
        setPeriodExpenses(txnRes.value.data);
      } else {
        setPeriodExpenses([]);
      }

      if (prevRes.status === 'fulfilled' && prevRes.value) {
        setPrevSummary(prevRes.value);
      } else {
        setPrevSummary(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedPeriodId) {
      setSummary(null);
      setPrevSummary(null);
      setWeekly(null);
      setPeriodExpenses([]);
      return;
    }
    setSimulatedDay(null);
    void loadAnalytics(selectedPeriodId, previousPeriod?.id ?? null);
  }, [selectedPeriodId, previousPeriod?.id, workspaceRevision, loadAnalytics]);

  const daysInfo = useMemo(() => {
    if (!summary?.budget_period) return { totalDays: 30, daysPassed: 1, daysLeft: 29 };
    return getPeriodDaysInfo(summary.budget_period.start_date, summary.budget_period.end_date);
  }, [summary]);

  const effectiveSimDay = simulatedDay ?? daysInfo.daysPassed;

  const sandbox = useMemo(() => {
    if (!summary) return null;
    return computeSandboxForecast(
      summary.total_limit,
      summary.total_spent,
      effectiveSimDay,
      daysInfo.totalDays,
    );
  }, [summary, effectiveSimDay, daysInfo.totalDays]);

  const sortedCategories = useMemo(() => {
    if (!summary?.by_category) return [];
    return [...summary.by_category].sort((a, b) => b.spent_amount - a.spent_amount);
  }, [summary]);

  const totalSpent = summary?.total_spent ?? 0;
  const totalIncome = summary?.total_income ?? weekly?.total_income ?? 0;
  const burnRate =
    summary?.burn_rate_per_day ??
    weekly?.burn_rate_per_day ??
    totalSpent / Math.max(1, daysInfo.daysPassed);
  const forecastDaysLeft =
    summary?.forecast_days_left !== undefined
      ? summary.forecast_days_left
      : weekly?.forecast_days_left !== undefined
        ? weekly.forecast_days_left
        : burnRate > 0 && summary
          ? Math.max(0, Math.floor(summary.remaining / burnRate))
          : null;

  const savingsRate =
    totalIncome > 0 ? Math.max(-100, ((totalIncome - totalSpent) / totalIncome) * 100) : null;

  const handlePeriodCreated = async (periodId: string) => {
    await refreshWorkspace();
    setSelectedPeriodId(periodId);
  };

  if (loadingWorkspace && !selectedPeriodId) {
    return (
      <div className="space-y-4">
        <KpiSkeletonStrip />
        <Skeleton className="h-[320px] w-full rounded-2xl" />
      </div>
    );
  }

  if (!selectedPeriodId && periods.length === 0) {
    return (
      <>
        <EmptyState
          icon="bar-chart-3"
          title="Chưa có dữ liệu phân tích"
          description="Tạo kỳ ngân sách và ghi nhận giao dịch để xem phân tích chi tiêu 4 tuần, tỷ trọng danh mục và dự báo tốc độ chi."
          actionLabel="Tạo kỳ ngân sách mới"
          onAction={() => setCreatePeriodOpen(true)}
        />
        <CreatePeriodModal
          open={createPeriodOpen}
          hasOpenPeriod={Boolean(currentPeriod)}
          onClose={() => setCreatePeriodOpen(false)}
          onCreated={handlePeriodCreated}
        />
      </>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header + Period Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-ink">Phân tích tài chính</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Xu hướng chi tiêu theo tuần, tỷ trọng danh mục và mô phỏng tốc độ tiêu hao.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="analytics-period-select" className="sr-only">
            Chọn kỳ ngân sách để phân tích
          </label>
          <select
            id="analytics-period-select"
            value={selectedPeriodId ?? ''}
            onChange={(e) => setSelectedPeriodId(e.target.value)}
            className="h-9 min-w-0 flex-1 rounded-xl border border-hairline bg-surface px-3 text-xs font-medium text-ink tabular-nums focus:border-brand focus:outline-none sm:flex-none"
          >
            {periods.map((period) => (
              <option key={period.id} value={period.id}>
                {getPeriodRangeLabel(period.start_date, period.end_date)}{' '}
                {period.status === 'open' ? '(Đang mở)' : '(Đã đóng)'}
              </option>
            ))}
          </select>
          <Button
            variant="soft"
            size="sm"
            leftIcon="plus"
            onClick={() => openDrawer({ type: 'transaction', defaultType: 'expense' })}
          >
            Ghi giao dịch
          </Button>
        </div>
      </div>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() =>
            selectedPeriodId && void loadAnalytics(selectedPeriodId, previousPeriod?.id ?? null)
          }
        />
      )}

      {loading && !summary ? (
        <div className="space-y-4">
          <KpiSkeletonStrip />
          <div className="grid gap-4 lg:grid-cols-12">
            <Skeleton className="h-[340px] w-full rounded-2xl lg:col-span-8" />
            <Skeleton className="h-[340px] w-full rounded-2xl lg:col-span-4" />
          </div>
        </div>
      ) : summary ? (
        <>
          <WrappedBanner
            periodLabel={getPeriodRangeLabel(
              summary.budget_period.start_date,
              summary.budget_period.end_date,
            )}
            percentUsed={summary.percent_used}
            onOpen={(variant) => {
              setWrappedVariant(variant);
              setWrappedOpen(true);
            }}
          />

          {/* 4 Analytical KPIs (Compact 2x2 Grid on Mobile) */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
            <Card padding="none" className="p-3 sm:p-4">
              <p className="truncate text-[11px] font-medium text-ink-muted sm:text-xs">TB chi / ngày</p>
              <div className="mt-1.5 truncate">
                <MoneyAmount
                  amount={burnRate}
                  currency={currency}
                  className="text-base font-bold sm:text-xl"
                />
              </div>
              <p className="mt-1 truncate text-[10px] text-ink-muted tabular-nums sm:text-[11px]">
                Trong {daysInfo.daysPassed} ngày đã qua
              </p>
            </Card>

            <Card padding="none" className="p-3 sm:p-4">
              <p className="truncate text-[11px] font-medium text-ink-muted sm:text-xs">TB chi / tuần</p>
              <div className="mt-1.5 truncate">
                <MoneyAmount
                  amount={weekly?.average_weekly_expense ?? totalSpent / 4}
                  currency={currency}
                  className="text-base font-bold text-brand-text sm:text-xl"
                />
              </div>
              <p className="mt-1 truncate text-[10px] text-ink-muted sm:text-[11px]">Chu kỳ 4 tuần</p>
            </Card>

            <Card padding="none" className="p-3 sm:p-4">
              <p className="truncate text-[11px] font-medium text-ink-muted sm:text-xs">Đủ ngân sách</p>
              <p className="mt-1.5 truncate text-base font-bold tracking-tight text-ink tabular-nums sm:text-xl">
                {forecastDaysLeft === null ? '—' : `${forecastDaysLeft} ngày`}
              </p>
              <p className="mt-1 truncate text-[10px] text-ink-muted tabular-nums sm:text-[11px]">
                Còn {daysInfo.daysLeft} ngày đến hết kỳ
              </p>
            </Card>

            <Card padding="none" className="p-3 sm:p-4">
              <p className="truncate text-[11px] font-medium text-ink-muted sm:text-xs">Tỷ lệ giữ lại</p>
              <p
                className={`mt-1.5 truncate text-base font-bold tracking-tight tabular-nums sm:text-xl ${
                  savingsRate === null
                    ? 'text-ink-muted'
                    : savingsRate >= 0
                      ? 'text-safe'
                      : 'text-exceeded'
                }`}
              >
                {savingsRate === null ? '—' : formatPercent(savingsRate, 0)}
              </p>
              <p className="mt-1 truncate text-[10px] text-ink-muted tabular-nums sm:text-[11px]">
                Thu: {formatCurrency(totalIncome, currency)}
              </p>
            </Card>
          </div>

          {/* Period-over-Period Comparison (MoM — Compact 2+1 Grid on Mobile) */}
          {prevSummary && (
            <Card padding="sm" className="sm:p-5">
              <div className="mb-2.5 flex items-center justify-between gap-2 sm:mb-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-ink">So sánh với kỳ trước</h3>
                  <p className="truncate text-[11px] text-ink-muted tabular-nums">
                    Kỳ trước: {getPeriodRangeLabel(prevSummary.budget_period.start_date, prevSummary.budget_period.end_date)}
                  </p>
                </div>
                <Badge tone="brand" className="shrink-0">MoM</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 tabular-nums">
                {(() => {
                  const spentDiff = summary.total_spent - prevSummary.total_spent;
                  const spentPct =
                    prevSummary.total_spent > 0
                      ? (spentDiff / prevSummary.total_spent) * 100
                      : null;
                  const incomeNow = summary.total_income ?? 0;
                  const incomePrev = prevSummary.total_income ?? 0;
                  const incomeDiff = incomeNow - incomePrev;
                  const incomePct =
                    incomePrev > 0 ? (incomeDiff / incomePrev) * 100 : null;
                  const prevBurn = prevSummary.burn_rate_per_day ?? 0;
                  const burnDiff = burnRate - prevBurn;
                  return (
                    <>
                      <div className="min-w-0 rounded-xl border border-hairline bg-subtle/45 p-2.5 sm:p-3">
                        <p className="truncate text-[10px] text-ink-muted sm:text-[11px]">Tổng chi tiêu</p>
                        <div className="mt-1 truncate">
                          <MoneyAmount
                            amount={summary.total_spent}
                            currency={currency}
                            className="text-xs font-bold sm:text-sm"
                          />
                        </div>
                        <p
                          className={`mt-1 truncate text-[10px] font-semibold sm:text-[11px] ${
                            spentDiff > 0 ? 'text-exceeded' : spentDiff < 0 ? 'text-safe' : 'text-ink-muted'
                          }`}
                        >
                          {spentDiff > 0 ? '+' : ''}
                          {formatCurrency(spentDiff, currency)}
                          {spentPct !== null ? ` (${spentPct > 0 ? '+' : ''}${spentPct.toFixed(0)}%)` : ''}
                        </p>
                      </div>
                      <div className="min-w-0 rounded-xl border border-hairline bg-subtle/45 p-2.5 sm:p-3">
                        <p className="truncate text-[10px] text-ink-muted sm:text-[11px]">Tổng thu nhập</p>
                        <div className="mt-1 truncate">
                          <MoneyAmount
                            amount={incomeNow}
                            currency={currency}
                            className="text-xs font-bold sm:text-sm"
                          />
                        </div>
                        <p
                          className={`mt-1 truncate text-[10px] font-semibold sm:text-[11px] ${
                            incomeDiff > 0 ? 'text-safe' : incomeDiff < 0 ? 'text-exceeded' : 'text-ink-muted'
                          }`}
                        >
                          {incomeDiff > 0 ? '+' : ''}
                          {formatCurrency(incomeDiff, currency)}
                          {incomePct !== null ? ` (${incomePct > 0 ? '+' : ''}${incomePct.toFixed(0)}%)` : ''}
                        </p>
                      </div>
                      <div className="col-span-2 flex items-center justify-between gap-2 rounded-xl border border-hairline bg-subtle/45 p-2.5 sm:col-span-1 sm:block sm:p-3">
                        <div className="min-w-0">
                          <p className="text-[10px] text-ink-muted sm:text-[11px]">Chi TB / ngày</p>
                          <p className="mt-0.5 text-xs font-bold text-ink sm:mt-1 sm:text-sm">
                            {formatCurrency(burnRate, currency)}/ngày
                          </p>
                        </div>
                        <p
                          className={`shrink-0 text-[10px] font-semibold sm:mt-1 sm:text-[11px] ${
                            burnDiff > 0 ? 'text-exceeded' : burnDiff < 0 ? 'text-safe' : 'text-ink-muted'
                          }`}
                        >
                          {burnDiff > 0 ? '+' : ''}
                          {formatCurrency(burnDiff, currency)}/ngày
                        </p>
                      </div>
                    </>
                  );
                })()}
              </div>
            </Card>
          )}

          {/* Primary Charts Grid */}
          <div className="grid items-start gap-5 lg:grid-cols-12">
            <Card padding="md" className="min-w-0 lg:col-span-7 xl:col-span-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-ink">Chi tiêu xếp chồng theo 4 tuần</h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Chạm vào cột hoặc thẻ tuần để xem cơ cấu danh mục từng tuần.
                  </p>
                </div>
                {weekly && (
                  <Badge tone="brand">
                    Tổng chi: {formatCurrency(weekly.total_expense, currency)}
                  </Badge>
                )}
              </div>

              {weekly && weekly.weeks.some((w) => w.total_expense > 0 || w.total_income > 0) ? (
                <Suspense fallback={<Skeleton className="h-[260px] w-full rounded-xl" />}>
                  <WeeklyStackedChart analytics={weekly} currency={currency} />
                </Suspense>
              ) : (
                <EmptyState
                  icon="bar-chart-3"
                  title="Chưa có dữ liệu biểu đồ tuần"
                  description="Ghi nhận giao dịch trong kỳ này để xem phân bố chi tiêu theo 4 tuần."
                  actionLabel="Ghi giao dịch"
                  onAction={() => openDrawer({ type: 'transaction', defaultType: 'expense' })}
                />
              )}
            </Card>

            <Card padding="md" className="min-w-0 lg:col-span-5 xl:col-span-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
                    <Icon name="pie-chart" size={15} />
                  </span>
                  <h3 className="text-sm font-semibold text-ink">Cơ cấu danh mục</h3>
                </div>
                <span className="text-[11px] text-ink-muted">Nhấn để lọc</span>
              </div>
              <Suspense fallback={<Skeleton className="h-[240px] w-full rounded-xl" />}>
                <CategoryDonutChart
                  categories={sortedCategories}
                  totalSpent={totalSpent}
                  currency={currency}
                  onSelectCategory={(catId) =>
                    navigate(`/transactions?category_id=${encodeURIComponent(catId)}`)
                  }
                />
              </Suspense>
            </Card>
          </div>

          {/* Secondary Row: Local Burn-Rate Sandbox + Largest Expenses */}
          <div className="grid items-start gap-5 lg:grid-cols-12">
            {/* Local What-If Simulator */}
            <Card padding="md" className="min-w-0 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
                    <Icon name="trending-up" size={15} />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ink">Mô phỏng tốc độ chi tiêu</h3>
                    <p className="text-[11px] text-ink-muted">Tính toán cục bộ — không thay đổi dữ liệu</p>
                  </div>
                </div>
              </div>

              {sandbox && (
                <div className="mt-4 space-y-4">
                  <div className="rounded-xl border border-hairline bg-subtle/50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="analytics-sandbox-slider" className="text-xs font-semibold text-ink">
                        Giả lập số ngày đã chi
                      </label>
                      <Badge tone="brand">
                        Ngày {effectiveSimDay}/{daysInfo.totalDays}
                      </Badge>
                    </div>
                    <input
                      id="analytics-sandbox-slider"
                      type="range"
                      min={1}
                      max={daysInfo.totalDays}
                      value={effectiveSimDay}
                      onChange={(e) => setSimulatedDay(Number(e.target.value))}
                      className="mt-3 h-2 w-full cursor-pointer accent-brand"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 tabular-nums">
                    <div className="rounded-xl border border-hairline bg-subtle/40 p-3">
                      <p className="text-[11px] text-ink-muted">Tốc độ giả lập</p>
                      <p className="mt-1 text-sm font-bold text-ink">
                        {formatCurrency(sandbox.simulatedDailyRate, currency)}/ngày
                      </p>
                    </div>
                    <div className="rounded-xl border border-hairline bg-subtle/40 p-3">
                      <p className="text-[11px] text-ink-muted">Dự kiến cuối kỳ</p>
                      <p
                        className="mt-1 text-sm font-bold"
                        style={{ color: BUDGET_COLORS[sandbox.level].hex }}
                      >
                        {formatCurrency(sandbox.projectedTotal, currency)}
                      </p>
                    </div>
                  </div>

                  <BudgetProgressBar
                    percent={summary.total_limit > 0 ? (sandbox.projectedTotal / summary.total_limit) * 100 : 0}
                    showBadge
                  />
                </div>
              )}
            </Card>

            {/* Largest Expenses in Period */}
            <Card padding="none" className="min-w-0 overflow-hidden lg:col-span-7">
              <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
                <div>
                  <h3 className="text-sm font-semibold text-ink">Khoản chi lớn nhất trong kỳ</h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Top 5 khoản chi có giá trị cao nhất để bạn dễ tối ưu.
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  rightIcon="chevron-right"
                  onClick={() => navigate(`/transactions?budget_period_id=${encodeURIComponent(summary.budget_period.id)}`)}
                >
                  Sổ giao dịch
                </Button>
              </div>

              {periodExpenses.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs text-ink-muted">
                  Chưa có khoản chi nào trong kỳ ngân sách này.
                </p>
              ) : (
                <div className="divide-y divide-hairline">
                  {periodExpenses.map((txn) => (
                    <TransactionItem
                      key={txn.id}
                      transaction={txn}
                      currency={currency}
                      showDate
                      onEdit={(t) => openDrawer({ type: 'transaction', transaction: t })}
                    />
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      ) : null}

      <CreatePeriodModal
        open={createPeriodOpen}
        hasOpenPeriod={Boolean(currentPeriod)}
        onClose={() => setCreatePeriodOpen(false)}
        onCreated={handlePeriodCreated}
      />

      <Suspense fallback={null}>
        <WrappedModal
          open={wrappedOpen}
          periodId={selectedPeriodId}
          initialVariant={wrappedVariant}
          onClose={() => setWrappedOpen(false)}
        />
      </Suspense>
    </div>
  );
};
