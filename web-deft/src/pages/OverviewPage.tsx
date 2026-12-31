import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BUDGET_COLORS,
  getThresholdLevel,
  type BudgetPeriodSummaryResponse,
  type BudgetPeriodWeeklyAnalyticsResponse,
  type Notification,
  type RecurringTransaction,
  type SavingsGoal,
  type Transaction,
} from '@shared/types';
import {
  budgetPeriodsApi,
  notificationsApi,
  recurringApi,
  savingsGoalsApi,
  transactionsApi,
} from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { getNotificationTier, getPeriodDaysInfo } from '@/utils/analytics';
import {
  extractApiError,
  formatCurrency,
  formatDate,
  formatPercent,
  getPeriodRangeLabel,
} from '@/utils/format';
import { DueRecurringBanner, getDueRecurringItems } from '@/components/DueRecurringBanner';
import { Icon } from '@/components/Icon';
import { KpiSkeletonStrip, Skeleton, TableSkeleton } from '@/components/Skeleton';
import { EmptyState, ErrorBanner } from '@/components/StateViews';
import { CreatePeriodModal } from '@/components/modals/CreatePeriodModal';
import { SmartQuickAddBar } from '@/components/SmartQuickAddBar';
import { StudentOnboardingWizard } from '@/components/StudentOnboardingWizard';
import { FrameDecorationOverlay } from '@/components/theme/ThemeDecorations';
import { MascotIllustration } from '@/components/theme/ThemeMascots';
import { ThemeStorySpotlight } from '@/components/theme/ThemeStorySpotlight';
import { Badge, BudgetProgressBar, Button, Card, MoneyAmount, TransactionItem } from '@/components/ui';

const WeeklyStackedChart = lazy(() => import('@/components/WeeklyStackedChart'));
const CategoryDonutChart = lazy(() => import('@/components/CategoryDonutChart'));

const MiniExpenseSparkline: React.FC<{ values: number[]; color: string }> = ({ values, color }) => {
  if (values.length < 2 || !values.some((v) => v > 0)) return null;
  const max = Math.max(...values, 1);
  const w = 104;
  const h = 30;
  const padX = 4;
  const padY = 4;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;
  const points = values.map((v, idx) => {
    const x = padX + (idx / Math.max(1, values.length - 1)) * innerW;
    const y = padY + innerH - (v / max) * innerH;
    return { x, y };
  });
  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${points[0].x.toFixed(1)},${h - padY} ${polyline} ${points[points.length - 1].x.toFixed(1)},${h - padY}`;
  const last = points[points.length - 1];

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      fill="none"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      <polygon points={area} fill={color} opacity="0.14" />
      <polyline
        points={polyline}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3" fill={color} />
    </svg>
  );
};

export const OverviewPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const themeCtx = useOptionalTheme();
  const heroMascot =
    themeCtx?.decorationsEnabled !== false
      ? (themeCtx?.activePack.skin.heroMascot ?? 'none')
      : 'none';
  const greeting = themeCtx?.activePack.skin.greeting;
  const {
    periods,
    categories,
    currentPeriod,
    selectedPeriodId,
    setSelectedPeriodId,
    loadingWorkspace,
    workspaceRevision,
    bumpRevision,
    refreshWorkspace,
    refreshUnreadCount,
    openDrawer,
  } = useWorkspace();
  const navigate = useNavigate();
  const currency = user?.currency ?? 'VND';

  const [summary, setSummary] = useState<BudgetPeriodSummaryResponse | null>(null);
  const [weekly, setWeekly] = useState<BudgetPeriodWeeklyAnalyticsResponse | null>(null);
  const [weeklyError, setWeeklyError] = useState<string>('');
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [alerts, setAlerts] = useState<Notification[]>([]);
  const [recentTxns, setRecentTxns] = useState<Transaction[]>([]);
  const [dueRecurring, setDueRecurring] = useState<RecurringTransaction[]>([]);
  const [applyingDueId, setApplyingDueId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [createPeriodOpen, setCreatePeriodOpen] = useState<boolean>(false);

  const loadData = useCallback(async (periodId: string) => {
    setLoading(true);
    setError('');
    setWeeklyError('');
    try {
      const [summaryRes, weeklyRes, goalsRes, notifRes, txnRes, recRes] = await Promise.allSettled([
        budgetPeriodsApi.getSummary(periodId),
        budgetPeriodsApi.getWeeklyAnalytics(periodId),
        savingsGoalsApi.list(),
        notificationsApi.list({ page: 1, limit: 3 }),
        transactionsApi.list({ budget_period_id: periodId, page: 1, limit: 5 }),
        recurringApi.list(),
      ]);

      if (summaryRes.status === 'fulfilled') {
        setSummary(summaryRes.value);
      } else {
        setSummary(null);
        setError(extractApiError(summaryRes.reason, 'Không thể tải tổng quan kỳ ngân sách.'));
      }

      if (weeklyRes.status === 'fulfilled') {
        setWeekly(weeklyRes.value);
      } else {
        setWeekly(null);
        setWeeklyError('Biểu đồ theo tuần hiện chưa có dữ liệu hoặc API chưa khả dụng.');
      }

      if (goalsRes.status === 'fulfilled') {
        setGoals(goalsRes.value.slice(0, 3));
      } else {
        setGoals([]);
      }

      if (notifRes.status === 'fulfilled') {
        setAlerts(notifRes.value.data);
      } else {
        setAlerts([]);
      }

      if (txnRes.status === 'fulfilled') {
        setRecentTxns(txnRes.value.data);
      } else {
        setRecentTxns([]);
      }

      if (recRes.status === 'fulfilled') {
        setDueRecurring(getDueRecurringItems(recRes.value));
      } else {
        setDueRecurring([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const handleApplyDueRecurring = useCallback(
    async (item: RecurringTransaction) => {
      setApplyingDueId(item.id);
      try {
        const res = await recurringApi.apply(item.id);
        showToast({
          variant: 'success',
          title: 'Đã ghi giao dịch định kỳ',
          description: `${res.transaction.formatted_amount ?? formatCurrency(Number(item.amount), currency)} · Kỳ kế tiếp: ${formatDate(res.recurring.next_due_date)}`,
        });
        bumpRevision();
        void refreshUnreadCount?.();
        if (selectedPeriodId) {
          await loadData(selectedPeriodId);
        }
      } catch (err) {
        showToast({
          variant: 'error',
          title: 'Không thể ghi giao dịch định kỳ',
          description: extractApiError(err, 'Vui lòng thử lại sau.'),
        });
      } finally {
        setApplyingDueId(null);
      }
    },
    [bumpRevision, currency, loadData, refreshUnreadCount, selectedPeriodId, showToast],
  );

  useEffect(() => {
    if (!selectedPeriodId) {
      setSummary(null);
      setWeekly(null);
      return;
    }
    void loadData(selectedPeriodId);
  }, [selectedPeriodId, workspaceRevision, loadData]);

  const daysInfo = useMemo(() => {
    if (!summary?.budget_period) return { totalDays: 30, daysPassed: 1, daysLeft: 29 };
    return getPeriodDaysInfo(summary.budget_period.start_date, summary.budget_period.end_date);
  }, [summary]);

  const totalSpent = summary?.total_spent ?? 0;
  const sortedCategories = useMemo(() => {
    if (!summary?.by_category) return [];
    return [...summary.by_category].sort((a, b) => b.spent_amount - a.spent_amount);
  }, [summary]);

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

  const elapsedPercent = Math.min(
    100,
    Math.max(0, (daysInfo.daysPassed / Math.max(1, daysInfo.totalDays)) * 100),
  );
  const spendPercent = summary?.percent_used ?? 0;
  const pacingDiff = spendPercent - elapsedPercent;
  const isPacingHigh = pacingDiff > 10;
  const isPacingFast = pacingDiff > 0 && pacingDiff <= 10;

  const handlePeriodCreated = async (periodId: string) => {
    await refreshWorkspace();
    setSelectedPeriodId(periodId);
  };

  if (loadingWorkspace && !selectedPeriodId) {
    return (
      <div className="space-y-4">
        <KpiSkeletonStrip />
        <TableSkeleton rows={5} />
      </div>
    );
  }

  if (!selectedPeriodId && periods.length === 0) {
    return (
      <>
        <StudentOnboardingWizard
          categories={categories}
          onCompleted={handlePeriodCreated}
          onOpenCustomModal={() => setCreatePeriodOpen(true)}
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

  const netCash = summary
    ? summary.cash_remaining ??
      weekly?.cash_remaining ??
      (summary.total_income ?? 0) - summary.total_spent
    : 0;
  const overallLevel = summary ? getThresholdLevel(summary.percent_used) : 'safe';
  const weeklyExpenseValues = weekly?.weeks?.map((w) => w.total_expense) ?? [];
  const paceDeltaRounded = Math.round(pacingDiff);
  const paceBadgeTone: 'exceeded' | 'caution' | 'safe' = isPacingHigh
    ? 'exceeded'
    : isPacingFast
      ? 'caution'
      : 'safe';
  const paceBadgeText = isPacingHigh
    ? `Nhanh hơn nhịp +${Math.max(1, paceDeltaRounded)}%`
    : isPacingFast
      ? `Hơi nhanh +${Math.max(1, paceDeltaRounded)}%`
      : paceDeltaRounded < -2
        ? `Tiết kiệm ${paceDeltaRounded}%`
        : 'Đúng nhịp';

  return (
    <div className="space-y-5">
      {/* Header Row with Period Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-tight text-ink">
            Xin chào, {user?.display_name ?? 'bạn'}
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            {greeting || 'Tình hình ngân sách, chi tiêu và mục tiêu trong kỳ hiện tại.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="overview-period-select" className="sr-only">
            Chọn kỳ ngân sách
          </label>
          <select
            id="overview-period-select"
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
            variant="secondary"
            size="sm"
            leftIcon="plus"
            onClick={() => setCreatePeriodOpen(true)}
          >
            Kỳ mới
          </Button>
        </div>
      </div>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => selectedPeriodId && void loadData(selectedPeriodId)}
        />
      )}

      {/* Natural-Language Quick-Add Bar */}
      {(categories?.length ?? 0) > 0 && <SmartQuickAddBar categories={categories} />}

      {/* Due Recurring Bills Reminder Banner (Web–Mobile UX parity) */}
      <DueRecurringBanner
        items={dueRecurring}
        currency={currency}
        applyingId={applyingDueId}
        onApply={(item) => void handleApplyDueRecurring(item)}
      />

      {loading && !summary ? (
        <div className="space-y-4">
          <KpiSkeletonStrip />
          <div className="grid gap-4 lg:grid-cols-12">
            <Skeleton className="h-[320px] w-full rounded-2xl lg:col-span-8" />
            <Skeleton className="h-[320px] w-full rounded-2xl lg:col-span-4" />
          </div>
        </div>
      ) : summary ? (
        <>
          {/* Smart Bento Hero + Financial Cards + Theme Story Spotlight */}
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Primary Safe-to-Spend Bento Hero Card */}
            <Card padding="none" className="relative flex flex-col overflow-visible lg:col-span-6">
              <FrameDecorationOverlay />
              <div
                className="overflow-hidden border-b border-brand-border/60 bg-brand-soft/75 px-5 py-3.5"
                style={{
                  borderTopLeftRadius: 'var(--radius-card)',
                  borderTopRightRadius: 'var(--radius-card)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-semibold text-brand-text">
                    <Icon name="wallet" size={15} />
                    {summary.remaining >= 0 ? 'Ngân sách còn lại' : 'Đã vượt hạn mức kỳ'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Badge tone={paceBadgeTone}>{paceBadgeText}</Badge>
                    <Badge tone="brand">
                      Ngày {daysInfo.daysPassed}/{daysInfo.totalDays}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <MoneyAmount
                      amount={summary.remaining}
                      currency={currency}
                      sign={summary.remaining < 0 ? '-' : 'none'}
                      tone={summary.remaining < 0 ? 'danger' : 'neutral'}
                      className="text-3xl font-bold"
                    />
                    <p className="mt-1 text-xs text-ink-muted tabular-nums">
                      Hạn mức: {formatCurrency(summary.total_limit, currency)} · Còn {daysInfo.daysLeft} ngày
                    </p>
                    {summary.remaining > 0 && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-safe/20 bg-safe/10 px-2.5 py-1 text-[11px] font-semibold text-safe tabular-nums">
                        <Icon name="shield-check" size={13} forceLucide />
                        <span>
                          Hôm nay được tiêu ~
                          {formatCurrency(
                            summary.safe_to_spend_per_day ??
                              Math.max(0, summary.remaining / Math.max(1, daysInfo.daysLeft)),
                            currency,
                          )}
                          /ngày
                        </span>
                      </div>
                    )}
                  </div>
                  {heroMascot !== 'none' && (
                    <div className="shrink-0">
                      <MascotIllustration mascot={heroMascot} size={74} />
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-1.5">
                  <BudgetProgressBar
                    percent={summary.percent_used}
                    pacePercent={elapsedPercent}
                    paceLabel="Nhịp ngày hôm nay"
                    showBadge
                  />
                  <p className="text-[11px] text-ink-muted tabular-nums">
                    Đã chi {formatPercent(summary.percent_used, 0)} · Nhịp kỳ {formatPercent(elapsedPercent, 0)} (vạch dọc = hôm nay)
                  </p>
                </div>

                {/* Fast Transaction Entry Shortcuts */}
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <Button
                    variant="primary"
                    size="md"
                    leftIcon="plus"
                    fullWidth
                    onClick={() => openDrawer({ type: 'transaction', defaultType: 'expense' })}
                  >
                    Chi tiêu
                  </Button>
                  <Button
                    variant="soft"
                    size="md"
                    leftIcon="arrow-down-left"
                    fullWidth
                    onClick={() => openDrawer({ type: 'transaction', defaultType: 'income' })}
                  >
                    Thu nhập
                  </Button>
                </div>
              </div>
            </Card>

            {/* Right Bento Stack: Spend Sparkline + Income/Net Cash + Theme Story Spotlight */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-6">
              <Card padding="md" className="flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-ink-muted">Đã chi tiêu</p>
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${BUDGET_COLORS[overallLevel].hex}16`,
                      color: BUDGET_COLORS[overallLevel].hex,
                    }}
                  >
                    <Icon name="credit-card" size={16} />
                  </span>
                </div>
                <div className="mt-3 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <MoneyAmount
                      amount={summary.total_spent}
                      currency={currency}
                      tone="neutral"
                      className="text-xl font-bold"
                    />
                    <div className="mt-2">
                      <Badge tone={overallLevel}>
                        {formatPercent(summary.percent_used, 0)} hạn mức
                      </Badge>
                    </div>
                  </div>
                  <MiniExpenseSparkline
                    values={weeklyExpenseValues}
                    color={BUDGET_COLORS[overallLevel].hex}
                  />
                </div>
              </Card>

              <Card padding="md" className="flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-ink-muted">Tổng thu nhập</p>
                    <MoneyAmount
                      amount={summary.total_income ?? weekly?.total_income ?? 0}
                      currency={currency}
                      sign="+"
                      tone="income"
                      className="mt-0.5 text-lg font-bold"
                    />
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-safe/10 text-safe">
                    <Icon name="arrow-down-left" size={16} />
                  </span>
                </div>

                <div className="border-t border-hairline pt-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-ink-muted">Dư ròng dòng tiền</p>
                      <MoneyAmount
                        amount={netCash}
                        currency={currency}
                        sign="auto"
                        tone={netCash < 0 ? 'danger' : 'neutral'}
                        className="mt-0.5 text-lg font-bold"
                      />
                    </div>
                    <Badge tone={netCash < 0 ? 'exceeded' : 'brand'}>
                      {netCash < 0 ? 'Chi vượt thu' : 'Cân đối dương'}
                    </Badge>
                  </div>
                </div>
              </Card>

              {/* Story-style Theme Spotlight Tile */}
              <ThemeStorySpotlight />
            </div>
          </div>

          {/* Calm Decision-Support Pacing Strip */}
          <div
            className={`card-elevated flex flex-col gap-3 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
              isPacingHigh
                ? 'border-exceeded/25 bg-exceeded/5 dark:bg-exceeded/10'
                : isPacingFast
                  ? 'border-caution/30 bg-caution/10'
                  : 'border-brand-border/70 bg-brand-soft/60'
            }`}
          >
            <div className="flex min-w-0 items-start gap-3">
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isPacingHigh
                    ? 'bg-exceeded/15 text-exceeded'
                    : isPacingFast
                      ? 'bg-caution/20 text-caution'
                      : 'bg-safe/15 text-safe'
                }`}
              >
                <Icon
                  name={isPacingHigh ? 'alert-triangle' : isPacingFast ? 'trending-up' : 'shield-check'}
                  size={17}
                />
              </span>
              <p className="text-xs leading-relaxed text-ink">
                Bạn đã dùng <strong className="tabular-nums">{formatPercent(summary.percent_used, 0)}</strong> ngân sách sau{' '}
                <strong className="tabular-nums">
                  {daysInfo.daysPassed}/{daysInfo.totalDays}
                </strong>{' '}
                ngày (TB <strong className="tabular-nums">{formatCurrency(burnRate, currency)}/ngày</strong>).{' '}
                {summary.remaining < 0 ? (
                  <span className="font-semibold text-exceeded">
                    Hạn mức đã vượt {formatCurrency(Math.abs(summary.remaining), currency)} — nên rà soát các khoản chi lớn.
                  </span>
                ) : forecastDaysLeft !== null && forecastDaysLeft < daysInfo.daysLeft ? (
                  <span>
                    Nếu giữ tốc độ này, ngân sách dự kiến cạn sau{' '}
                    <strong className="tabular-nums">{forecastDaysLeft} ngày</strong>.
                  </span>
                ) : (
                  <span className="text-ink-secondary">
                    Nhịp chi tiêu đang ổn định so với {daysInfo.daysLeft} ngày còn lại.
                  </span>
                )}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {daysInfo.daysLeft <= 5 && summary.budget_period.status === 'open' && (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon="plus"
                  onClick={() => setCreatePeriodOpen(true)}
                >
                  Tạo kỳ mới
                </Button>
              )}
              <Link
                to="/analytics"
                className="inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-xl border border-hairline bg-surface px-3 text-xs font-semibold text-brand-text transition-colors hover:border-brand-border hover:bg-brand-soft"
              >
                Xem phân tích
                <Icon name="chevron-right" size={14} />
              </Link>
            </div>
          </div>

          {/* Balanced 12-Col Layout */}
          <div className="grid items-start gap-5 lg:grid-cols-12">
            {/* Primary Column (7 cols) */}
            <div className="min-w-0 space-y-5 lg:col-span-7 xl:col-span-8">
              {/* Recent Transactions */}
              <Card padding="none" className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">Giao dịch gần đây</h3>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Chạm vào giao dịch bất kỳ để chỉnh sửa nhanh.
                    </p>
                  </div>
                  <Link
                    to="/transactions"
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-text transition-colors hover:bg-brand-soft"
                  >
                    Tất cả
                    <Icon name="chevron-right" size={14} />
                  </Link>
                </div>

                {recentTxns.length === 0 ? (
                  <div className="p-6 text-center">
                    <p className="text-xs text-ink-muted">Chưa có giao dịch nào được ghi nhận.</p>
                    <Button
                      variant="soft"
                      size="sm"
                      leftIcon="plus"
                      className="mt-3"
                      onClick={() => openDrawer({ type: 'transaction', defaultType: 'expense' })}
                    >
                      Ghi giao dịch đầu tiên
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-hairline">
                    {recentTxns.map((txn) => (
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

              {/* Category Budgets Breakdown */}
              <Card padding="none" className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">Tiến độ ngân sách danh mục</h3>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Nhấn vào danh mục để xem các giao dịch tương ứng.
                    </p>
                  </div>
                  <Link
                    to="/budgets"
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-text transition-colors hover:bg-brand-soft"
                  >
                    Quản lý
                    <Icon name="chevron-right" size={14} />
                  </Link>
                </div>

                {sortedCategories.length === 0 ? (
                  <div className="p-5">
                    <EmptyState
                      icon="pie-chart"
                      title="Chưa thiết lập hạn mức danh mục"
                      description="Thêm hạn mức cho từng danh mục chi tiêu để nhận cảnh báo sớm khi gần chạm ngưỡng."
                      actionLabel="Thêm hạn mức"
                      onAction={() => navigate('/budgets')}
                    />
                  </div>
                ) : (
                  <div className="divide-y divide-hairline">
                    {sortedCategories.slice(0, 6).map((cat) => {
                      const level = getThresholdLevel(cat.percent_used);
                      const barColor = BUDGET_COLORS[level].hex;
                      const share =
                        cat.share_of_total_percent !== undefined
                          ? cat.share_of_total_percent
                          : totalSpent > 0
                            ? (cat.spent_amount / totalSpent) * 100
                            : 0;
                      const isSafe = level === 'safe';
                      return (
                        <button
                          key={cat.category_id}
                          type="button"
                          onClick={() =>
                            navigate(`/transactions?category_id=${encodeURIComponent(cat.category_id)}`)
                          }
                          className="group block w-full px-5 py-4 text-left transition-colors hover:bg-subtle/60"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="flex min-w-0 items-center gap-3">
                              <span
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                                style={
                                  isSafe
                                    ? { backgroundColor: 'var(--brand-soft)', color: 'var(--brand-text)' }
                                    : { backgroundColor: `${barColor}1A`, color: barColor }
                                }
                              >
                                <Icon name={cat.category_icon ?? 'tag'} size={16} />
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold text-ink">
                                  {cat.category_name ?? 'Danh mục'}
                                </span>
                                <span className="block text-[11px] text-ink-muted tabular-nums">
                                  Tỷ trọng {formatPercent(share)} tổng chi
                                </span>
                              </span>
                            </span>
                            <div className="shrink-0 text-right text-xs tabular-nums">
                              <span className="block font-semibold text-ink">
                                {formatCurrency(cat.spent_amount, currency)}
                              </span>
                              <span className="text-[11px] text-ink-muted">
                                / {formatCurrency(cat.limit_amount, currency)}
                              </span>
                            </div>
                          </div>
                          <BudgetProgressBar
                            percent={cat.percent_used}
                            pacePercent={elapsedPercent}
                            paceLabel="Nhịp ngày hôm nay"
                            showBadge
                            className="mt-3"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Weekly Spending Chart Snapshot */}
              <Card padding="md">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">Chi tiêu theo 4 tuần</h3>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Nhấn vào tuần để xem chi tiết từng danh mục.
                    </p>
                  </div>
                  <Link
                    to="/analytics"
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-text transition-colors hover:bg-brand-soft"
                  >
                    Phân tích đầy đủ
                    <Icon name="chevron-right" size={14} />
                  </Link>
                </div>

                {weekly ? (
                  weekly.weeks.some((w) => w.total_expense > 0 || w.total_income > 0) ? (
                    <Suspense fallback={<Skeleton className="h-[240px] w-full rounded-xl" />}>
                      <WeeklyStackedChart analytics={weekly} currency={currency} />
                    </Suspense>
                  ) : (
                    <EmptyState
                      icon="bar-chart-3"
                      title="Chưa có giao dịch trong kỳ này"
                      description="Ghi giao dịch đầu tiên để hiển thị biểu đồ chi tiêu xếp chồng theo 4 tuần."
                      actionLabel="Ghi giao dịch"
                      onAction={() => openDrawer({ type: 'transaction', defaultType: 'expense' })}
                    />
                  )
                ) : (
                  <ErrorBanner
                    message={weeklyError || 'Không thể tải biểu đồ phân tích theo tuần.'}
                    onRetry={() => selectedPeriodId && void loadData(selectedPeriodId)}
                  />
                )}
              </Card>
            </div>

            {/* Companion Rail (5 / 4 cols) */}
            <div className="min-w-0 space-y-5 lg:col-span-5 xl:col-span-4">
              {/* Category Share Donut */}
              <Card padding="md">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
                      <Icon name="pie-chart" size={15} />
                    </span>
                    <h3 className="text-sm font-semibold text-ink">Tỷ trọng chi tiêu</h3>
                  </div>
                  <span className="text-[11px] font-medium text-ink-muted">Theo danh mục</span>
                </div>
                <Suspense fallback={<Skeleton className="h-[220px] w-full rounded-xl" />}>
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

              {/* Top Savings Goals */}
              <Card padding="md">
                <div className="mb-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-safe/10 text-safe">
                      <Icon name="target" size={15} />
                    </span>
                    <h3 className="text-sm font-semibold text-ink">Mục tiêu tiết kiệm</h3>
                  </div>
                  <Link to="/goals" className="shrink-0 whitespace-nowrap text-xs font-semibold text-brand-text hover:underline">
                    Xem tất cả
                  </Link>
                </div>
                {goals.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-hairline bg-subtle/50 p-4 text-center">
                    <p className="text-xs text-ink-muted">Chưa có mục tiêu tiết kiệm nào.</p>
                    <Button
                      variant="soft"
                      size="sm"
                      leftIcon="plus"
                      className="mt-2.5"
                      onClick={() => openDrawer({ type: 'goal' })}
                    >
                      Tạo mục tiêu
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {goals.map((goal) => {
                      const done = goal.progress_percent >= 100;
                      return (
                        <div key={goal.id} className="rounded-xl border border-hairline bg-subtle/45 p-3">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-semibold text-ink">{goal.name}</span>
                            <span
                              className={`shrink-0 font-semibold tabular-nums ${
                                done ? 'text-safe' : 'text-brand-text'
                              }`}
                            >
                              {formatPercent(goal.progress_percent, 0)}
                            </span>
                          </div>
                          <BudgetProgressBar
                            percent={goal.progress_percent}
                            tone={done ? 'safe' : 'brand'}
                            height="sm"
                            className="mt-2"
                          />
                          <p className="mt-1.5 text-[11px] text-ink-muted tabular-nums">
                            {formatCurrency(goal.saved_amount, currency)} / {formatCurrency(goal.target_amount, currency)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Recent Alerts */}
              <Card padding="md">
                <div className="mb-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-warning/10 text-warning">
                      <Icon name="bell" size={15} />
                    </span>
                    <h3 className="text-sm font-semibold text-ink">Cảnh báo gần đây</h3>
                  </div>
                  <Link to="/notifications" className="shrink-0 whitespace-nowrap text-xs font-semibold text-brand-text hover:underline">
                    Hộp thư
                  </Link>
                </div>
                {alerts.length === 0 ? (
                  <p className="text-xs text-ink-muted">Chưa có cảnh báo ngưỡng nào.</p>
                ) : (
                  <div className="space-y-2.5">
                    {alerts.map((alert) => {
                      const tier = getNotificationTier(alert);
                      return (
                        <Link
                          key={alert.id}
                          to="/notifications"
                          className={`block rounded-xl border border-hairline border-l-[3px] ${tier.borderClass} px-3.5 py-3 transition-colors hover:bg-subtle ${
                            alert.is_read ? 'bg-surface' : 'bg-brand-soft/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-1.5">
                              {!alert.is_read && (
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                              )}
                              <span className="truncate text-xs font-semibold text-ink">
                                {alert.title}
                              </span>
                            </span>
                            <span
                              className={`shrink-0 rounded-lg px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${tier.pillClass}`}
                            >
                              {tier.badgeText}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] text-ink-secondary">
                            {alert.message}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </>
      ) : null}

      <CreatePeriodModal
        open={createPeriodOpen}
        hasOpenPeriod={Boolean(currentPeriod)}
        onClose={() => setCreatePeriodOpen(false)}
        onCreated={handlePeriodCreated}
      />
    </div>
  );
};
