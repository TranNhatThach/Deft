import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BUDGET_COLORS,
  getThresholdLevel,
  type Budget,
  type Category,
  type CategoryType,
} from '@shared/types';
import { budgetPeriodsApi, budgetsApi, categoriesApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import {
  extractApiError,
  formatCurrency,
  formatPercent,
  getPeriodRangeLabel,
} from '@/utils/format';
import { CATEGORY_ICON_CHOICES, Icon } from '@/components/Icon';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CreatePeriodModal } from '@/components/modals/CreatePeriodModal';
import { RecurringBillsPanel } from '@/components/RecurringBillsPanel';
import { TableSkeleton } from '@/components/Skeleton';
import { EmptyState, ErrorBanner } from '@/components/StateViews';
import { Badge, BudgetProgressBar, Button, Card, Input, MoneyAmount, Select } from '@/components/ui';

export type BudgetsTab = 'budgets' | 'categories' | 'recurring';

export function resolveBudgetsTab(raw: string | null): BudgetsTab {
  if (raw === 'categories' || raw === 'recurring') return raw;
  return 'budgets';
}

export const BudgetsPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const {
    periods,
    currentPeriod,
    selectedPeriodId,
    setSelectedPeriodId,
    selectedPeriod,
    categories,
    workspaceRevision,
    bumpRevision,
    refreshWorkspace,
    openDrawer,
  } = useWorkspace();
  const { showToast } = useToast();
  const currency = user?.currency ?? 'VND';

  const [activeTab, setActiveTab] = useState<BudgetsTab>(() =>
    resolveBudgetsTab(searchParams.get('tab')),
  );

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setActiveTab(resolveBudgetsTab(tabParam));
    }
  }, [searchParams]);
  const [copyingBudgets, setCopyingBudgets] = useState<boolean>(false);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loadingBudgets, setLoadingBudgets] = useState<boolean>(false);
  const [budgetError, setBudgetError] = useState<string>('');
  const [createPeriodOpen, setCreatePeriodOpen] = useState<boolean>(false);
  const [closePeriodTarget, setClosePeriodTarget] = useState<string | null>(null);
  const [closingPeriod, setClosingPeriod] = useState<boolean>(false);
  const [deleteBudgetTarget, setDeleteBudgetTarget] = useState<Budget | null>(null);
  const [deletingBudget, setDeletingBudget] = useState<boolean>(false);

  // Category CRUD state
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState<string>('');
  const [catType, setCatType] = useState<CategoryType>('expense');
  const [catIcon, setCatIcon] = useState<string>('tag');
  const [catError, setCatError] = useState<string>('');
  const [savingCat, setSavingCat] = useState<boolean>(false);
  const [deleteCatTarget, setDeleteCatTarget] = useState<Category | null>(null);
  const [deletingCat, setDeletingCat] = useState<boolean>(false);

  const loadBudgets = useCallback(async (periodId: string) => {
    setLoadingBudgets(true);
    setBudgetError('');
    try {
      const data = await budgetPeriodsApi.getBudgets(periodId);
      setBudgets(data);
    } catch (err) {
      setBudgetError(extractApiError(err, 'Không thể tải danh sách hạn mức.'));
    } finally {
      setLoadingBudgets(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedPeriodId) {
      setBudgets([]);
      return;
    }
    void loadBudgets(selectedPeriodId);
  }, [selectedPeriodId, workspaceRevision, loadBudgets]);

  const existingCategoryIds = useMemo(
    () => budgets.map((b) => b.category_id),
    [budgets],
  );

  const totalAllocated = useMemo(
    () => budgets.reduce((sum, b) => sum + b.limit_amount, 0),
    [budgets],
  );
  const unallocated = selectedPeriod ? selectedPeriod.total_limit - totalAllocated : 0;
  const allocatedPercent =
    selectedPeriod && selectedPeriod.total_limit > 0
      ? (totalAllocated / selectedPeriod.total_limit) * 100
      : 0;

  const handleClosePeriod = async () => {
    if (!closePeriodTarget) return;
    setClosingPeriod(true);
    try {
      await budgetPeriodsApi.close(closePeriodTarget);
      showToast({ variant: 'success', title: 'Đã đóng kỳ ngân sách' });
      setClosePeriodTarget(null);
      await refreshWorkspace();
      bumpRevision();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể đóng kỳ',
        description: extractApiError(err),
      });
    } finally {
      setClosingPeriod(false);
    }
  };

  const handleDeleteBudget = async () => {
    if (!deleteBudgetTarget) return;
    setDeletingBudget(true);
    try {
      await budgetsApi.remove(deleteBudgetTarget.id);
      showToast({ variant: 'success', title: 'Đã xóa hạn mức danh mục' });
      setDeleteBudgetTarget(null);
      bumpRevision();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể xóa hạn mức',
        description: extractApiError(err),
      });
    } finally {
      setDeletingBudget(false);
    }
  };

  const resetCategoryForm = () => {
    setEditingCat(null);
    setCatName('');
    setCatType('expense');
    setCatIcon('tag');
    setCatError('');
  };

  const startEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatType(cat.type);
    setCatIcon(cat.icon ?? 'tag');
    setCatError('');
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatError('');
    const trimmed = catName.trim();
    if (trimmed.length < 2) {
      setCatError('Tên danh mục cần ít nhất 2 ký tự.');
      return;
    }

    setSavingCat(true);
    try {
      if (editingCat) {
        await categoriesApi.update(editingCat.id, { name: trimmed, icon: catIcon });
        showToast({ variant: 'success', title: 'Đã cập nhật danh mục' });
      } else {
        await categoriesApi.create({ name: trimmed, type: catType, icon: catIcon });
        showToast({ variant: 'success', title: 'Đã tạo danh mục mới' });
      }
      resetCategoryForm();
      await refreshWorkspace();
      bumpRevision();
    } catch (err) {
      setCatError(extractApiError(err, 'Không thể lưu danh mục.'));
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteCatTarget) return;
    setDeletingCat(true);
    try {
      await categoriesApi.remove(deleteCatTarget.id);
      showToast({ variant: 'success', title: 'Đã xóa danh mục' });
      if (editingCat?.id === deleteCatTarget.id) resetCategoryForm();
      setDeleteCatTarget(null);
      await refreshWorkspace();
      bumpRevision();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể xóa danh mục',
        description: extractApiError(
          err,
          'Danh mục đang gắn với giao dịch hoặc hạn mức hiện có.',
        ),
      });
      setDeleteCatTarget(null);
    } finally {
      setDeletingCat(false);
    }
  };

  const handlePeriodCreated = async (periodId: string) => {
    await refreshWorkspace();
    setSelectedPeriodId(periodId);
    bumpRevision();
  };

  const previousPeriod = useMemo(
    () => periods.find((p) => p.id !== selectedPeriod?.id) ?? null,
    [periods, selectedPeriod],
  );

  const handleCopyPreviousBudgets = async () => {
    if (!selectedPeriod || !previousPeriod) return;
    setCopyingBudgets(true);
    try {
      const copied = await budgetPeriodsApi.copyBudgets(selectedPeriod.id, previousPeriod.id);
      setBudgets(copied);
      showToast({
        variant: 'success',
        title: 'Đã sao chép hạn mức từ kỳ trước',
        description: `${copied.length} danh mục từ kỳ ${getPeriodRangeLabel(previousPeriod.start_date, previousPeriod.end_date)}`,
      });
      bumpRevision();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể sao chép hạn mức',
        description: extractApiError(err),
      });
    } finally {
      setCopyingBudgets(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Tabs */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold tracking-tight text-ink sm:text-lg">
              Ngân sách &amp; Danh mục
            </h2>
            <p className="mt-0.5 hidden text-xs text-ink-muted sm:block">
              Quản lý kỳ ngân sách, phân bổ hạn mức danh mục và bộ danh mục thu/chi.
            </p>
          </div>
          <div className="shrink-0 sm:hidden">
            <Button
              variant="primary"
              size="sm"
              leftIcon="plus"
              className="whitespace-nowrap"
              onClick={() => setCreatePeriodOpen(true)}
            >
              Kỳ mới
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Chế độ xem ngân sách"
            className="grid w-full grid-cols-3 gap-1 rounded-xl border border-hairline bg-subtle p-1 sm:inline-flex sm:w-auto sm:flex-none"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'budgets'}
              onClick={() => setActiveTab('budgets')}
              className={`h-9 whitespace-nowrap rounded-lg px-2 text-[11px] font-medium transition-colors sm:h-8 sm:px-3 sm:text-xs ${
                activeTab === 'budgets'
                  ? 'bg-surface font-semibold text-brand-text shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <span className="sm:hidden">Hạn mức</span>
              <span className="hidden sm:inline">Hạn mức kỳ</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'recurring'}
              onClick={() => setActiveTab('recurring')}
              className={`h-9 whitespace-nowrap rounded-lg px-2 text-[11px] font-medium transition-colors sm:h-8 sm:px-3 sm:text-xs ${
                activeTab === 'recurring'
                  ? 'bg-surface font-semibold text-brand-text shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Định kỳ
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'categories'}
              onClick={() => setActiveTab('categories')}
              className={`h-9 whitespace-nowrap rounded-lg px-2 text-[11px] font-medium transition-colors sm:h-8 sm:px-3 sm:text-xs ${
                activeTab === 'categories'
                  ? 'bg-surface font-semibold text-brand-text shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Danh mục ({categories.length})
            </button>
          </div>

          <div className="hidden shrink-0 sm:block">
            <Button
              variant="primary"
              size="sm"
              leftIcon="plus"
              className="whitespace-nowrap"
              onClick={() => setCreatePeriodOpen(true)}
            >
              Tạo kỳ mới
            </Button>
          </div>
        </div>
      </div>

      {activeTab === 'budgets' ? (
        <div className="grid items-start gap-5 lg:grid-cols-12">
          {/* Mobile Period Switcher (hidden on desktop where right rail is visible) */}
          {periods.length > 1 && (
            <div className="lg:hidden">
              <Select
                id="mobile-budget-period-select"
                label="Chọn kỳ ngân sách"
                value={selectedPeriodId ?? ''}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                className="tabular-nums"
              >
                {periods.map((period) => (
                  <option key={period.id} value={period.id}>
                    {getPeriodRangeLabel(period.start_date, period.end_date)}{' '}
                    {period.status === 'open' ? '(Đang mở)' : '(Đã đóng)'}
                  </option>
                ))}
              </Select>
            </div>
          )}

          {/* Primary Column: Selected Period + Category Budgets */}
          <div className="min-w-0 space-y-4 lg:col-span-8">
            {!selectedPeriod ? (
              <EmptyState
                icon="calendar-range"
                title="Chưa có kỳ ngân sách"
                description="Tạo kỳ ngân sách mới để phân bổ hạn mức cho từng danh mục chi tiêu."
                actionLabel="Tạo kỳ ngân sách mới"
                onAction={() => setCreatePeriodOpen(true)}
              />
            ) : (
              <>
                <Card padding="md">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-ink tabular-nums">
                          Kỳ {getPeriodRangeLabel(selectedPeriod.start_date, selectedPeriod.end_date)}
                        </h3>
                        <Badge tone={selectedPeriod.status === 'open' ? 'safe' : 'neutral'}>
                          {selectedPeriod.status === 'open' ? 'Đang mở' : 'Đã đóng'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        Tổng quan phân bổ hạn mức danh mục trong kỳ ngân sách này.
                      </p>
                    </div>

                    {selectedPeriod.status === 'open' && (
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        {previousPeriod && (
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon="copy"
                            loading={copyingBudgets}
                            onClick={() => void handleCopyPreviousBudgets()}
                          >
                            <span className="sm:hidden">Chép kỳ trước</span>
                            <span className="hidden sm:inline">Sao chép kỳ trước</span>
                          </Button>
                        )}
                        <Button
                          variant="soft"
                          size="sm"
                          leftIcon="plus"
                          onClick={() =>
                            openDrawer({
                              type: 'budget',
                              budgetPeriodId: selectedPeriod.id,
                              existingCategoryIds,
                            })
                          }
                        >
                          <span className="sm:hidden">Hạn mức</span>
                          <span className="hidden sm:inline">Thêm hạn mức</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setClosePeriodTarget(selectedPeriod.id)}
                          className="text-exceeded hover:bg-exceeded/10 hover:text-exceeded"
                        >
                          Đóng kỳ
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Allocation Metrics (Compact 3-Col Strip on Mobile) */}
                  <div className="mt-3.5 grid grid-cols-3 gap-2 sm:mt-4 sm:gap-2.5">
                    <div className="min-w-0 rounded-xl border border-hairline bg-subtle/50 px-2.5 py-2 sm:px-3.5 sm:py-3">
                      <p className="truncate text-[10px] text-ink-muted sm:text-[11px]">Tổng kỳ</p>
                      <div className="mt-0.5 truncate">
                        <MoneyAmount
                          amount={selectedPeriod.total_limit}
                          currency={currency}
                          className="text-xs font-bold sm:text-sm"
                        />
                      </div>
                    </div>
                    <div className="min-w-0 rounded-xl border border-hairline bg-subtle/50 px-2.5 py-2 sm:px-3.5 sm:py-3">
                      <p className="truncate text-[10px] text-ink-muted sm:text-[11px]">Phân bổ</p>
                      <div className="mt-0.5 truncate">
                        <MoneyAmount
                          amount={totalAllocated}
                          currency={currency}
                          className="text-xs font-bold text-brand-text sm:text-sm"
                        />
                      </div>
                    </div>
                    <div className="min-w-0 rounded-xl border border-hairline bg-subtle/50 px-2.5 py-2 sm:px-3.5 sm:py-3">
                      <p className="truncate text-[10px] text-ink-muted sm:text-[11px]">
                        {unallocated >= 0 ? 'Chưa phân bổ' : 'Vượt kỳ'}
                      </p>
                      <div className="mt-0.5 truncate">
                        <MoneyAmount
                          amount={Math.abs(unallocated)}
                          currency={currency}
                          tone={unallocated >= 0 ? 'neutral' : 'danger'}
                          className="text-xs font-bold sm:text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <BudgetProgressBar
                      percent={allocatedPercent}
                      tone={allocatedPercent > 100 ? 'threshold' : 'brand'}
                      className="flex-1"
                    />
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        allocatedPercent > 100 ? 'text-exceeded' : 'text-brand-text'
                      }`}
                    >
                      {formatPercent(allocatedPercent, 0)} phân bổ
                    </span>
                  </div>
                </Card>

                {budgetError && (
                  <ErrorBanner
                    message={budgetError}
                    onRetry={() => void loadBudgets(selectedPeriod.id)}
                  />
                )}

                {loadingBudgets ? (
                  <TableSkeleton rows={4} />
                ) : budgets.length === 0 ? (
                  <EmptyState
                    icon="pie-chart"
                    title="Chưa có hạn mức danh mục trong kỳ này"
                    description="Gán hạn mức cụ thể cho từng danh mục chi tiêu để nhận cảnh báo khi vượt 50%, 70%, 80% và 100%."
                    actionLabel={selectedPeriod.status === 'open' ? 'Thêm hạn mức đầu tiên' : undefined}
                    onAction={
                      selectedPeriod.status === 'open'
                        ? () =>
                            openDrawer({
                              type: 'budget',
                              budgetPeriodId: selectedPeriod.id,
                              existingCategoryIds,
                            })
                        : undefined
                    }
                  />
                ) : (
                  <>
                    {/* Unified Mobile Category Budgets List (Compact divided rows) */}
                    <Card padding="none" className="divide-y divide-hairline overflow-hidden md:hidden">
                      {budgets.map((budget) => {
                        const cat =
                          budget.category ?? categories.find((c) => c.id === budget.category_id);
                        const pct =
                          budget.percent_used ??
                          (budget.limit_amount > 0
                            ? (budget.spent_amount / budget.limit_amount) * 100
                            : 0);
                        const level = getThresholdLevel(pct);
                        const barColor = BUDGET_COLORS[level].hex;
                        const remaining = budget.limit_amount - budget.spent_amount;

                        return (
                          <div key={budget.id} className="px-3.5 py-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                                  style={
                                    level === 'safe'
                                      ? { backgroundColor: 'var(--brand-soft)', color: 'var(--brand-text)' }
                                      : { backgroundColor: `${barColor}1A`, color: barColor }
                                  }
                                >
                                  <Icon name={cat?.icon ?? 'tag'} size={16} />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-ink">
                                    {cat?.name ?? 'Danh mục'}
                                  </p>
                                  <p
                                    className={`text-[11px] tabular-nums ${
                                      remaining >= 0 ? 'text-ink-muted' : 'font-medium text-exceeded'
                                    }`}
                                  >
                                    {remaining >= 0
                                      ? `Còn ${formatCurrency(remaining, currency)}`
                                      : `Vượt ${formatCurrency(Math.abs(remaining), currency)}`}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={selectedPeriod.status === 'closed'}
                                  aria-label={`Sửa hạn mức ${cat?.name ?? ''}`}
                                  onClick={() =>
                                    openDrawer({
                                      type: 'budget',
                                      budgetPeriodId: selectedPeriod.id,
                                      budget: { ...budget, category: cat },
                                      existingCategoryIds,
                                    })
                                  }
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-brand-soft hover:text-brand-text disabled:opacity-40"
                                >
                                  <Icon name="pencil" size={13} />
                                </button>
                                <button
                                  type="button"
                                  disabled={selectedPeriod.status === 'closed'}
                                  aria-label={`Xóa hạn mức ${cat?.name ?? ''}`}
                                  onClick={() => setDeleteBudgetTarget(budget)}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-exceeded/10 hover:text-exceeded disabled:opacity-40"
                                >
                                  <Icon name="trash-2" size={13} />
                                </button>
                              </div>
                            </div>

                            <BudgetProgressBar percent={pct} height="sm" showBadge className="mt-2.5" />

                            <p className="mt-1.5 text-[11px] text-ink-muted tabular-nums">
                              Đã chi <strong className="text-ink">{formatCurrency(budget.spent_amount, currency)}</strong> / {formatCurrency(budget.limit_amount, currency)}
                            </p>
                          </div>
                        );
                      })}
                    </Card>

                    {/* Desktop Aligned Table */}
                    <Card padding="none" className="hidden overflow-hidden md:block">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-hairline bg-subtle/70 text-[11px] font-semibold text-ink-muted">
                            <th className="px-5 py-3">Danh mục</th>
                            <th className="px-4 py-3 text-right">Đã chi</th>
                            <th className="px-4 py-3 text-right">Hạn mức</th>
                            <th className="px-4 py-3 text-right">Tiến độ</th>
                            <th className="px-5 py-3 text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline">
                          {budgets.map((budget) => {
                            const cat =
                              budget.category ??
                              categories.find((c) => c.id === budget.category_id);
                            const pct =
                              budget.percent_used ??
                              (budget.limit_amount > 0
                                ? (budget.spent_amount / budget.limit_amount) * 100
                                : 0);
                            const level = getThresholdLevel(pct);
                            const barColor = BUDGET_COLORS[level].hex;
                            return (
                              <tr key={budget.id} className="transition-colors hover:bg-subtle/50">
                                <td className="px-5 py-3.5">
                                  <span className="flex items-center gap-3 font-semibold text-ink">
                                    <span
                                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                                      style={
                                        level === 'safe'
                                          ? { backgroundColor: 'var(--brand-soft)', color: 'var(--brand-text)' }
                                          : { backgroundColor: `${barColor}1A`, color: barColor }
                                      }
                                    >
                                      <Icon name={cat?.icon ?? 'tag'} size={15} />
                                    </span>
                                    <span>{cat?.name ?? 'Danh mục'}</span>
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                                  {formatCurrency(budget.spent_amount, currency)}
                                </td>
                                <td className="px-4 py-3.5 text-right text-ink-secondary tabular-nums">
                                  {formatCurrency(budget.limit_amount, currency)}
                                </td>
                                <td className="w-[190px] px-4 py-3.5">
                                  <BudgetProgressBar percent={pct} height="sm" showBadge />
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={selectedPeriod.status === 'closed'}
                                      aria-label={`Sửa hạn mức ${cat?.name ?? ''}`}
                                      title={selectedPeriod.status === 'closed' ? 'Kỳ đã đóng không thể chỉnh sửa' : 'Sửa hạn mức'}
                                      onClick={() =>
                                        openDrawer({
                                          type: 'budget',
                                          budgetPeriodId: selectedPeriod.id,
                                          budget: { ...budget, category: cat },
                                          existingCategoryIds,
                                        })
                                      }
                                      className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted hover:bg-brand-soft hover:text-brand-text disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                      <Icon name="pencil" size={14} />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={selectedPeriod.status === 'closed'}
                                      aria-label={`Xóa hạn mức ${cat?.name ?? ''}`}
                                      title={selectedPeriod.status === 'closed' ? 'Kỳ đã đóng không thể chỉnh sửa' : 'Xóa hạn mức'}
                                      onClick={() => setDeleteBudgetTarget(budget)}
                                      className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted hover:bg-exceeded/10 hover:text-exceeded disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                      <Icon name="trash-2" size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </Card>
                  </>
                )}
              </>
            )}
          </div>

          {/* Desktop Period History Right Rail */}
          <Card padding="none" className="hidden overflow-hidden lg:col-span-4 lg:block">
            <div className="border-b border-hairline px-5 py-4">
              <h3 className="text-sm font-semibold text-ink">Lịch sử kỳ ngân sách</h3>
              <p className="mt-0.5 text-xs text-ink-muted">Chọn kỳ để xem lại hạn mức chi tiết.</p>
            </div>
            {periods.length === 0 ? (
              <p className="px-5 py-6 text-center text-xs text-ink-muted">Chưa có lịch sử kỳ.</p>
            ) : (
              <div className="divide-y divide-hairline">
                {periods.map((period) => {
                  const active = period.id === selectedPeriod?.id;
                  return (
                    <button
                      key={period.id}
                      type="button"
                      onClick={() => setSelectedPeriodId(period.id)}
                      className={`flex w-full items-center justify-between gap-2 border-l-[3px] px-5 py-3.5 text-left transition-colors ${
                        active
                          ? 'border-l-brand bg-brand-soft/60'
                          : 'border-l-transparent hover:bg-subtle/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className={`truncate text-xs font-semibold tabular-nums ${active ? 'text-brand-text' : 'text-ink'}`}>
                          {getPeriodRangeLabel(period.start_date, period.end_date)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                          {formatCurrency(period.total_limit, currency)}
                        </p>
                      </div>
                      <Badge tone={period.status === 'open' ? 'safe' : 'neutral'}>
                        {period.status === 'open' ? 'Mở' : 'Đóng'}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      ) : activeTab === 'recurring' ? (
        <RecurringBillsPanel categories={categories} />
      ) : (
        /* Category Management Panel */
        <div className="grid items-start gap-5 lg:grid-cols-12">
          <Card padding="none" className="min-w-0 overflow-hidden lg:col-span-7">
            <div className="border-b border-hairline px-5 py-4">
              <h3 className="text-sm font-semibold text-ink">Danh mục của bạn</h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Không thể xóa danh mục đang liên kết với giao dịch hoặc hạn mức hiện có.
              </p>
            </div>
            {categories.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon="tag"
                  title="Chưa có danh mục"
                  description="Tạo danh mục chi tiêu và thu nhập bằng biểu mẫu bên cạnh."
                />
              </div>
            ) : (
              <div className="divide-y divide-hairline">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-subtle/50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          cat.type === 'income'
                            ? 'bg-safe/10 text-safe'
                            : 'bg-brand-soft text-brand-text'
                        }`}
                      >
                        <Icon name={cat.icon ?? 'tag'} size={16} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{cat.name}</p>
                        <p className="text-[11px] text-ink-muted">
                          {cat.type === 'income' ? 'Thu nhập' : 'Chi tiêu'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Sửa danh mục ${cat.name}`}
                        onClick={() => startEditCategory(cat)}
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted hover:bg-brand-soft hover:text-brand-text"
                      >
                        <Icon name="pencil" size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa danh mục ${cat.name}`}
                        onClick={() => setDeleteCatTarget(cat)}
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted hover:bg-exceeded/10 hover:text-exceeded"
                      >
                        <Icon name="trash-2" size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card padding="md" className="min-w-0 lg:col-span-5">
            <form onSubmit={handleCategorySubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink">
                  {editingCat ? 'Sửa danh mục' : 'Thêm danh mục mới'}
                </h3>
                {editingCat && (
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="text-xs font-semibold text-brand-text hover:underline"
                  >
                    Hủy sửa
                  </button>
                )}
              </div>

              <Input
                id="cat-name"
                type="text"
                required
                maxLength={50}
                label="Tên danh mục"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Ví dụ: Ăn uống, Học phí, Làm thêm..."
                error={catError || undefined}
              />

              {!editingCat && (
                <Select
                  id="cat-type"
                  label="Loại danh mục"
                  value={catType}
                  onChange={(e) => setCatType(e.target.value as CategoryType)}
                >
                  <option value="expense">Chi tiêu</option>
                  <option value="income">Thu nhập</option>
                </Select>
              )}

              <div>
                <span className="mb-2 block text-xs font-semibold text-ink-secondary">
                  Biểu tượng (Lucide)
                </span>
                <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Chọn biểu tượng danh mục">
                  {CATEGORY_ICON_CHOICES.map((choice) => {
                    const active = catIcon === choice.key;
                    return (
                      <button
                        key={choice.key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={choice.label}
                        title={choice.label}
                        onClick={() => setCatIcon(choice.key)}
                        className={`flex h-10 items-center justify-center rounded-xl border transition-colors ${
                          active
                            ? 'border-brand bg-brand-soft text-brand-text ring-1 ring-brand-border'
                            : 'border-hairline bg-subtle/60 text-ink-secondary hover:text-ink'
                        }`}
                      >
                        <Icon name={choice.key} size={17} />
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                fullWidth
                leftIcon={editingCat ? 'check' : 'plus'}
                loading={savingCat}
              >
                {savingCat ? 'Đang lưu...' : editingCat ? 'Lưu danh mục' : 'Tạo danh mục'}
              </Button>
            </form>
          </Card>
        </div>
      )}

      <CreatePeriodModal
        open={createPeriodOpen}
        hasOpenPeriod={Boolean(currentPeriod)}
        onClose={() => setCreatePeriodOpen(false)}
        onCreated={handlePeriodCreated}
      />

      <ConfirmDialog
        open={Boolean(closePeriodTarget)}
        title="Đóng kỳ ngân sách này?"
        description="Sau khi đóng, kỳ vẫn xem lại được trong lịch sử nhưng không thể thêm hạn mức mới vào kỳ đã đóng."
        confirmLabel="Đóng kỳ"
        danger
        loading={closingPeriod}
        onCancel={() => setClosePeriodTarget(null)}
        onConfirm={() => void handleClosePeriod()}
      />

      <ConfirmDialog
        open={Boolean(deleteBudgetTarget)}
        title="Xóa hạn mức danh mục?"
        description="Các giao dịch của danh mục này sẽ không bị xóa, nhưng cảnh báo ngưỡng theo hạn mức sẽ dừng lại."
        confirmLabel="Xóa hạn mức"
        danger
        loading={deletingBudget}
        onCancel={() => setDeleteBudgetTarget(null)}
        onConfirm={() => void handleDeleteBudget()}
      />

      <ConfirmDialog
        open={Boolean(deleteCatTarget)}
        title={`Xóa danh mục "${deleteCatTarget?.name ?? ''}"?`}
        description="Hành động này chỉ thành công nếu danh mục chưa gắn với giao dịch hoặc hạn mức nào."
        confirmLabel="Xóa danh mục"
        danger
        loading={deletingCat}
        onCancel={() => setDeleteCatTarget(null)}
        onConfirm={() => void handleDeleteCategory()}
      />
    </div>
  );
};
