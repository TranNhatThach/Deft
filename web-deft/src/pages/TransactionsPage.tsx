import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Transaction, TransactionSortOption, TransactionType } from '@shared/types';
import { transactionsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import {
  buildCsvContent,
  extractApiError,
  formatCurrency,
  formatDate,
  getDateGroupLabel,
  getPeriodRangeLabel,
  toDateInputValue,
  triggerFileDownload,
} from '@/utils/format';
import { Icon } from '@/components/Icon';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { SmartQuickAddBar } from '@/components/SmartQuickAddBar';
import { TableSkeleton } from '@/components/Skeleton';
import { EmptyState, ErrorBanner } from '@/components/StateViews';
import { Button, Card, MoneyAmount, TransactionItem } from '@/components/ui';

const PAGE_LIMIT = 20;
const CSV_MAX_ROWS = 2000;

export const TransactionsPage: React.FC = () => {
  const { user } = useAuth();
  const { categories, periods, workspaceRevision, bumpRevision, refreshUnreadCount, openDrawer } =
    useWorkspace();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const currency = user?.currency ?? 'VND';

  const [search, setSearch] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>(
    () => searchParams.get('category_id') ?? '',
  );
  const [periodFilter, setPeriodFilter] = useState<string>(
    () => searchParams.get('budget_period_id') ?? '',
  );
  const [minAmount, setMinAmount] = useState<string>('');
  const [maxAmount, setMaxAmount] = useState<string>('');
  const [sortBy, setSortBy] = useState<TransactionSortOption>('date_desc');
  const [page, setPage] = useState<number>(1);
  const [showMobileFilters, setShowMobileFilters] = useState<boolean>(false);

  const [rows, setRows] = useState<Transaction[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [exportingCsv, setExportingCsv] = useState<boolean>(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState<boolean>(false);
  const [bulkDeleting, setBulkDeleting] = useState<boolean>(false);

  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  useEffect(() => {
    const paramCat = searchParams.get('category_id') ?? '';
    const paramPeriod = searchParams.get('budget_period_id') ?? '';
    if (paramCat !== categoryFilter) setCategoryFilter(paramCat);
    if (paramPeriod !== periodFilter) setPeriodFilter(paramPeriod);
    // Sync only when URL query changes from outside
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const parsedMin = useMemo(() => {
    const v = Number(minAmount.replace(/,/g, '').trim());
    return minAmount.trim() && Number.isFinite(v) && v >= 0 ? v : undefined;
  }, [minAmount]);

  const parsedMax = useMemo(() => {
    const v = Number(maxAmount.replace(/,/g, '').trim());
    return maxAmount.trim() && Number.isFinite(v) && v >= 0 ? v : undefined;
  }, [maxAmount]);

  const buildFilterQuery = useCallback(
    () => ({
      search: search.trim() || undefined,
      type: typeFilter === 'all' ? undefined : typeFilter,
      category_id: categoryFilter || undefined,
      budget_period_id: periodFilter || undefined,
      min_amount: parsedMin,
      max_amount: parsedMax,
      sort: sortBy,
    }),
    [search, typeFilter, categoryFilter, periodFilter, parsedMin, parsedMax, sortBy],
  );

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await transactionsApi.list({
        ...buildFilterQuery(),
        page,
        limit: PAGE_LIMIT,
      });
      setRows(res.data);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages));
      setSelectedIds(new Set());
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải danh sách giao dịch.'));
    } finally {
      setLoading(false);
    }
  }, [buildFilterQuery, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchTransactions();
    }, search || minAmount || maxAmount ? 220 : 0);
    return () => window.clearTimeout(timer);
  }, [fetchTransactions, workspaceRevision, search, minAmount, maxAmount]);

  const summaryMetrics = useMemo(() => {
    let totalExpense = 0;
    let totalIncome = 0;
    for (const txn of rows) {
      if (txn.type === 'expense') totalExpense += Number(txn.amount) || 0;
      else totalIncome += Number(txn.amount) || 0;
    }
    return {
      totalExpense,
      totalIncome,
      netCashflow: totalIncome - totalExpense,
    };
  }, [rows]);

  const groupedRows = useMemo(() => {
    if (sortBy === 'amount_desc' || sortBy === 'amount_asc') {
      return rows.length > 0
        ? [
            {
              dateKey: 'sorted-amount',
              label:
                sortBy === 'amount_desc'
                  ? 'Sắp xếp: Số tiền cao → thấp'
                  : 'Sắp xếp: Số tiền thấp → cao',
              items: rows,
              net: summaryMetrics.netCashflow,
            },
          ]
        : [];
    }

    const groups: Array<{ dateKey: string; label: string; items: Transaction[]; net: number }> = [];
    const map = new Map<string, Transaction[]>();

    for (const txn of rows) {
      const key = txn.transaction_date.slice(0, 10);
      const list = map.get(key) ?? [];
      list.push(txn);
      map.set(key, list);
    }

    for (const [dateKey, items] of map.entries()) {
      const net = items.reduce(
        (sum, t) => sum + (t.type === 'income' ? Number(t.amount) || 0 : -(Number(t.amount) || 0)),
        0,
      );
      groups.push({ dateKey, label: getDateGroupLabel(dateKey), items, net });
    }
    return groups;
  }, [rows, sortBy, summaryMetrics.netCashflow]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, (typeof categories)[number]>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllPage = () => {
    if (selectedIds.size === rows.length && rows.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(rows.map((r) => r.id)));
    }
  };

  const handleCategoryChange = (value: string) => {
    setCategoryFilter(value);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (value) next.set('category_id', value);
    else next.delete('category_id');
    setSearchParams(next, { replace: true });
  };

  const handlePeriodChange = (value: string) => {
    setPeriodFilter(value);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (value) next.set('budget_period_id', value);
    else next.delete('budget_period_id');
    setSearchParams(next, { replace: true });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    let backup = deleteTarget;
    setDeleting(true);
    try {
      // Preserve receipt image for Undo when list rows omit base64 blobs
      if (backup.has_receipt && backup.receipt_image === undefined) {
        try {
          backup = await transactionsApi.getById(backup.id);
        } catch {
          // Proceed with delete even if receipt prefetch fails
        }
      }
      await transactionsApi.remove(backup.id);
      setDeleteTarget(null);
      bumpRevision();
      void refreshUnreadCount();
      showToast({
        variant: 'success',
        title: 'Đã xóa giao dịch',
        description: backup.note || formatCurrency(backup.amount, currency),
        durationMs: 5200,
        action: {
          label: 'Hoàn tác',
          onClick: async () => {
            try {
              await transactionsApi.create({
                category_id: backup.category_id,
                amount: backup.amount,
                type: backup.type,
                note: backup.note ?? null,
                receipt_image: backup.receipt_image ?? null,
                transaction_date: backup.transaction_date.slice(0, 10),
              });
              showToast({ variant: 'info', title: 'Đã khôi phục giao dịch' });
              bumpRevision();
              void refreshUnreadCount();
            } catch (err) {
              showToast({
                variant: 'error',
                title: 'Không thể hoàn tác',
                description: extractApiError(err),
              });
            }
          },
        },
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể xóa giao dịch',
        description: extractApiError(err),
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDeleteConfirm = async () => {
    if (selectedIds.size === 0) return;
    setBulkDeleting(true);
    let okCount = 0;
    let failCount = 0;
    for (const id of selectedIds) {
      try {
        await transactionsApi.remove(id);
        okCount += 1;
      } catch {
        failCount += 1;
      }
    }
    setBulkDeleting(false);
    setBulkDeleteOpen(false);
    setSelectedIds(new Set());
    bumpRevision();
    void refreshUnreadCount();
    showToast({
      variant: failCount > 0 ? 'warning' : 'success',
      title: `Đã xóa ${okCount} giao dịch${failCount > 0 ? ` (${failCount} lỗi)` : ''}`,
    });
  };

  const handleExportCsv = async () => {
    if (total === 0) {
      showToast({ variant: 'info', title: 'Không có giao dịch để xuất CSV' });
      return;
    }
    setExportingCsv(true);
    try {
      const collected: Transaction[] = [];
      const queryBase = buildFilterQuery();
      let currentPage = 1;
      let maxPages = 1;

      while (currentPage <= maxPages && collected.length < CSV_MAX_ROWS) {
        const res = await transactionsApi.list({
          ...queryBase,
          page: currentPage,
          limit: 100,
        });
        collected.push(...res.data);
        maxPages = Math.max(1, res.totalPages);
        currentPage += 1;
      }

      const headers = ['Ngày', 'Loại', 'Danh mục', 'Số tiền', 'Đơn vị', 'Ghi chú'];
      const dataRows = collected.slice(0, CSV_MAX_ROWS).map((txn) => {
        const cat = txn.category ?? categoryMap.get(txn.category_id);
        return [
          formatDate(txn.transaction_date),
          txn.type === 'expense' ? 'Chi tiêu' : 'Thu nhập',
          cat?.name ?? '',
          txn.type === 'expense' ? -txn.amount : txn.amount,
          currency,
          txn.note ?? '',
        ];
      });
      const csv = buildCsvContent(headers, dataRows);
      triggerFileDownload(
        csv,
        `deft-transactions-${toDateInputValue()}.csv`,
        'text/csv;charset=utf-8',
      );
      showToast({
        variant: 'success',
        title: `Đã xuất ${dataRows.length} giao dịch ra CSV`,
        description:
          total > CSV_MAX_ROWS
            ? `Giới hạn xuất tối đa ${CSV_MAX_ROWS} dòng mỗi lần.`
            : undefined,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể xuất CSV',
        description: extractApiError(err),
      });
    } finally {
      setExportingCsv(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('');
    setPeriodFilter('');
    setMinAmount('');
    setMaxAmount('');
    setSortBy('date_desc');
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const advancedFilterCount = [
    categoryFilter,
    periodFilter,
    minAmount.trim(),
    maxAmount.trim(),
    sortBy !== 'date_desc' ? '1' : '',
  ].filter(Boolean).length;

  const hasFilters = Boolean(
    search.trim() ||
      typeFilter !== 'all' ||
      advancedFilterCount > 0,
  );

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Compact 1-Row Page Header on Mobile */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold tracking-tight text-ink sm:text-lg">
            Sổ giao dịch
          </h2>
          <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums sm:text-xs">
            {total} giao dịch phù hợp
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon="download"
            loading={exportingCsv}
            onClick={() => void handleExportCsv()}
            disabled={total === 0}
            className="whitespace-nowrap"
          >
            <span className="sm:hidden">CSV</span>
            <span className="hidden sm:inline">Xuất CSV ({total})</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon="plus"
            onClick={() => openDrawer({ type: 'transaction', defaultType: 'expense' })}
            className="whitespace-nowrap"
          >
            <span className="sm:hidden">Ghi</span>
            <span className="hidden sm:inline">Ghi giao dịch</span>
          </Button>
        </div>
      </div>

      {/* Smart Natural-Language Quick-Add */}
      {categories.length > 0 && <SmartQuickAddBar categories={categories} />}

      {/* Mobile-First Collapsible Filter Toolbar */}
      <Card padding="sm" className="space-y-2.5">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Icon
                name="search"
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <label htmlFor="txn-search" className="sr-only">
                Tìm theo ghi chú hoặc danh mục
              </label>
              <input
                id="txn-search"
                type="search"
                maxLength={100}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm ghi chú, nội dung giao dịch..."
                className="h-10 w-full rounded-xl border border-hairline bg-subtle/60 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/15 md:text-xs"
              />
            </div>

            <button
              type="button"
              aria-expanded={showMobileFilters}
              aria-label="Bật tắt bộ lọc nâng cao"
              onClick={() => setShowMobileFilters((prev) => !prev)}
              className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors md:hidden ${
                showMobileFilters || advancedFilterCount > 0
                  ? 'border-brand-border bg-brand-soft text-brand-text'
                  : 'border-hairline bg-subtle/60 text-ink-secondary hover:text-ink'
              }`}
            >
              <Icon name="sliders-horizontal" size={14} forceLucide />
              <span>Lọc</span>
              {advancedFilterCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white tabular-nums">
                  {advancedFilterCount}
                </span>
              )}
            </button>
          </div>

          <div
            role="group"
            aria-label="Lọc loại giao dịch"
            className="grid grid-cols-3 gap-1 rounded-xl border border-hairline bg-subtle p-1 md:inline-flex"
          >
            {(
              [
                { value: 'all', label: 'Tất cả' },
                { value: 'expense', label: 'Chi tiêu' },
                { value: 'income', label: 'Thu nhập' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={typeFilter === opt.value}
                onClick={() => {
                  setTypeFilter(opt.value);
                  setPage(1);
                }}
                className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors ${
                  typeFilter === opt.value
                    ? 'bg-surface font-semibold text-brand-text shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category, Period, Amount Range & Sort (Collapsed on mobile until toggled) */}
        <div
          className={`${
            showMobileFilters ? 'grid' : 'hidden'
          } grid-cols-2 gap-2 md:grid md:grid-cols-2 lg:flex lg:flex-wrap lg:items-center`}
        >
          <select
            id="txn-category-filter"
            aria-label="Lọc theo danh mục"
            value={categoryFilter}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="col-span-2 h-10 w-full rounded-xl border border-hairline bg-subtle/60 px-3 text-xs font-medium text-ink focus:border-brand focus:bg-surface focus:outline-none sm:col-span-1 lg:w-auto lg:min-w-[160px]"
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            id="txn-period-filter"
            aria-label="Lọc theo kỳ ngân sách"
            value={periodFilter}
            onChange={(e) => handlePeriodChange(e.target.value)}
            className="col-span-2 h-10 w-full rounded-xl border border-hairline bg-subtle/60 px-3 text-xs font-medium text-ink tabular-nums focus:border-brand focus:bg-surface focus:outline-none sm:col-span-1 lg:w-auto lg:min-w-[170px]"
          >
            <option value="">Tất cả kỳ ngân sách</option>
            {periods.map((period) => (
              <option key={period.id} value={period.id}>
                {getPeriodRangeLabel(period.start_date, period.end_date)}
              </option>
            ))}
          </select>

          <input
            type="number"
            inputMode="decimal"
            min={0}
            aria-label="Số tiền tối thiểu"
            placeholder="Từ số tiền"
            value={minAmount}
            onChange={(e) => {
              setMinAmount(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-xl border border-hairline bg-subtle/60 px-3 text-xs text-ink tabular-nums placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none lg:w-28"
          />

          <input
            type="number"
            inputMode="decimal"
            min={0}
            aria-label="Số tiền tối đa"
            placeholder="Đến số tiền"
            value={maxAmount}
            onChange={(e) => {
              setMaxAmount(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-xl border border-hairline bg-subtle/60 px-3 text-xs text-ink tabular-nums placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none lg:w-28"
          />

          <select
            id="txn-sort"
            aria-label="Sắp xếp giao dịch"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as TransactionSortOption);
              setPage(1);
            }}
            className="col-span-2 h-10 w-full rounded-xl border border-hairline bg-subtle/60 px-3 text-xs font-medium text-ink focus:border-brand focus:bg-surface focus:outline-none sm:col-span-1 lg:w-auto"
          >
            <option value="date_desc">Mới nhất</option>
            <option value="date_asc">Cũ nhất</option>
            <option value="amount_desc">Số tiền cao → thấp</option>
            <option value="amount_asc">Số tiền thấp → cao</option>
          </select>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon="rotate-ccw"
              onClick={resetFilters}
              className="col-span-2 justify-self-start lg:col-span-1"
            >
              Đặt lại
            </Button>
          )}
        </div>
      </Card>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand-border bg-brand-soft/75 px-4 py-2.5 text-xs">
          <span className="font-semibold text-brand-text tabular-nums">
            Đã chọn {selectedIds.size} giao dịch
          </span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
              Bỏ chọn
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon="trash-2"
              onClick={() => setBulkDeleteOpen(true)}
            >
              Xóa hàng loạt
            </Button>
          </div>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={() => void fetchTransactions()} />}

      {/* Summary Strip (Compact 2+1 Bento on Mobile) */}
      {!loading && rows.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
          <Card padding="none" className="flex items-center justify-between gap-2 p-3 sm:p-3.5">
            <div className="min-w-0">
              <p className="truncate text-[10px] font-medium text-ink-muted sm:text-[11px]">
                Tổng chi <span className="hidden sm:inline">(trang này)</span>
              </p>
              <div className="mt-0.5 truncate">
                <MoneyAmount
                  amount={summaryMetrics.totalExpense}
                  currency={currency}
                  sign="-"
                  tone="expense"
                  className="text-sm font-bold sm:text-base"
                />
              </div>
            </div>
            <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-subtle text-ink-secondary sm:flex">
              <Icon name="arrow-up-right" size={16} />
            </span>
          </Card>

          <Card padding="none" className="flex items-center justify-between gap-2 p-3 sm:p-3.5">
            <div className="min-w-0">
              <p className="truncate text-[10px] font-medium text-ink-muted sm:text-[11px]">
                Tổng thu <span className="hidden sm:inline">(trang này)</span>
              </p>
              <div className="mt-0.5 truncate">
                <MoneyAmount
                  amount={summaryMetrics.totalIncome}
                  currency={currency}
                  sign="+"
                  tone="income"
                  className="text-sm font-bold sm:text-base"
                />
              </div>
            </div>
            <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-safe/10 text-safe sm:flex">
              <Icon name="arrow-down-left" size={16} />
            </span>
          </Card>

          <Card padding="none" className="col-span-2 flex items-center justify-between gap-2 p-3 sm:col-span-1 sm:p-3.5">
            <p className="text-[11px] font-medium text-ink-muted sm:hidden">Chênh lệch ròng</p>
            <div className="hidden min-w-0 sm:block">
              <p className="text-[11px] font-medium text-ink-muted">Chênh lệch ròng</p>
              <div className="mt-0.5 truncate">
                <MoneyAmount
                  amount={summaryMetrics.netCashflow}
                  currency={currency}
                  sign="auto"
                  tone={
                    summaryMetrics.netCashflow > 0
                      ? 'income'
                      : summaryMetrics.netCashflow < 0
                        ? 'danger'
                        : 'neutral'
                  }
                  className="text-base font-bold"
                />
              </div>
            </div>
            <div className="sm:hidden">
              <MoneyAmount
                amount={summaryMetrics.netCashflow}
                currency={currency}
                sign="auto"
                tone={
                  summaryMetrics.netCashflow > 0
                    ? 'income'
                    : summaryMetrics.netCashflow < 0
                      ? 'danger'
                      : 'neutral'
                }
                className="text-sm font-bold"
              />
            </div>
            <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-text sm:flex">
              <Icon name="wallet" size={16} />
            </span>
          </Card>
        </div>
      )}

      {/* Transactions List */}
      {loading ? (
        <TableSkeleton rows={6} />
      ) : groupedRows.length === 0 ? (
        <EmptyState
          icon="receipt"
          title={hasFilters ? 'Không tìm thấy giao dịch phù hợp' : 'Chưa có giao dịch nào'}
          description={
            hasFilters
              ? 'Thử thay đổi từ khóa tìm kiếm hoặc bỏ bớt bộ lọc.'
              : 'Bắt đầu ghi lại các khoản chi tiêu và thu nhập hàng ngày để theo dõi ngân sách chính xác.'
          }
          actionLabel={hasFilters ? 'Xóa bộ lọc' : 'Ghi giao dịch đầu tiên'}
          onAction={
            hasFilters
              ? resetFilters
              : () => openDrawer({ type: 'transaction', defaultType: 'expense' })
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-hairline bg-surface px-4 py-2 sm:px-5">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
              <input
                type="checkbox"
                checked={rows.length > 0 && selectedIds.size === rows.length}
                onChange={toggleSelectAllPage}
                className="h-4 w-4 rounded accent-brand"
              />
              <span>Chọn tất cả trang này</span>
            </label>
          </div>

          {groupedRows.map((group) => (
            <div key={group.dateKey}>
              <div className="flex items-center justify-between border-b border-hairline bg-subtle/70 px-4 py-2.5 sm:px-5">
                <span className="text-xs font-semibold text-ink-secondary">{group.label}</span>
                <div className="flex items-center gap-3 text-xs tabular-nums">
                  <span className="text-ink-muted">{group.items.length} mục</span>
                  <MoneyAmount
                    amount={group.net}
                    currency={currency}
                    sign="auto"
                    tone={group.net > 0 ? 'income' : 'neutral'}
                    className={`font-semibold ${group.net > 0 ? '' : 'text-ink-secondary'}`}
                  />
                </div>
              </div>
              <div className="divide-y divide-hairline">
                {group.items.map((txn) => (
                  <TransactionItem
                    key={txn.id}
                    transaction={txn}
                    category={categoryMap.get(txn.category_id)}
                    currency={currency}
                    showDate={sortBy === 'amount_desc' || sortBy === 'amount_asc'}
                    selectable
                    selected={selectedIds.has(txn.id)}
                    onToggleSelect={toggleSelect}
                    onEdit={(t) => openDrawer({ type: 'transaction', transaction: t })}
                    onDelete={(t) => setDeleteTarget(t)}
                  />
                ))}
              </div>
            </div>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-hairline bg-subtle/30 px-4 py-3 text-xs text-ink-secondary sm:px-5">
              <span className="tabular-nums">
                Trang {page} / {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon="chevron-left"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Trước
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  rightIcon="chevron-right"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Sau
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa giao dịch?"
        description="Bạn có 5 giây để nhấn Hoàn tác ngay sau khi xóa."
        confirmLabel="Xóa giao dịch"
        danger
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteConfirm()}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        title={`Xóa ${selectedIds.size} giao dịch đã chọn?`}
        description="Số tiền chi tiêu trong kỳ ngân sách liên quan sẽ được tính lại tự động."
        confirmLabel="Xóa tất cả đã chọn"
        danger
        loading={bulkDeleting}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={() => void handleBulkDeleteConfirm()}
      />
    </div>
  );
};
