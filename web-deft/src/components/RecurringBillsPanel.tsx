import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MIN_FINANCIAL_AMOUNT,
  type Category,
  type RecurringFrequency,
  type RecurringTransaction,
  type TransactionType,
} from '@shared/types';
import { recurringApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import {
  extractApiError,
  formatCurrency,
  formatDate,
  toDateInputValue,
} from '@/utils/format';
import { Icon } from './Icon';
import { ConfirmDialog } from './ConfirmDialog';
import { TableSkeleton } from './Skeleton';
import { EmptyState, ErrorBanner } from './StateViews';
import { Badge, Button, Card, Input, Select } from './ui';

const FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  daily: 'Hàng ngày',
  weekly: 'Hàng tuần',
  monthly: 'Hàng tháng',
};

interface RecurringBillsPanelProps {
  categories: Category[];
}

export const RecurringBillsPanel: React.FC<RecurringBillsPanelProps> = ({ categories }) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { workspaceRevision, bumpRevision, refreshUnreadCount } = useWorkspace();
  const currency = user?.currency ?? 'VND';

  const [items, setItems] = useState<RecurringTransaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecurringTransaction | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  // Form state
  const [type, setType] = useState<TransactionType>('expense');
  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );
  const [categoryId, setCategoryId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [nextDueDate, setNextDueDate] = useState<string>(() => toDateInputValue());
  const [formError, setFormError] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const effectiveCategoryId = filteredCategories.some((c) => c.id === categoryId)
    ? categoryId
    : filteredCategories[0]?.id ?? '';

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await recurringApi.list();
      setItems(data);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải danh sách hóa đơn định kỳ.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems, workspaceRevision]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const num = Number(amount.replace(/,/g, '').trim());
    if (!Number.isFinite(num) || num < MIN_FINANCIAL_AMOUNT) {
      setFormError('Vui lòng nhập số tiền hợp lệ lớn hơn 0.');
      return;
    }
    if (!effectiveCategoryId) {
      setFormError('Vui lòng tạo ít nhất 1 danh mục phù hợp trước.');
      return;
    }

    setSaving(true);
    try {
      await recurringApi.create({
        category_id: effectiveCategoryId,
        amount: num,
        type,
        note: note.trim() || null,
        frequency,
        next_due_date: nextDueDate,
      });
      setAmount('');
      setNote('');
      showToast({ variant: 'success', title: 'Đã thêm giao dịch định kỳ' });
      await loadItems();
    } catch (err) {
      setFormError(extractApiError(err, 'Không thể lưu giao dịch định kỳ.'));
    } finally {
      setSaving(false);
    }
  };

  const handleApply = async (item: RecurringTransaction) => {
    setApplyingId(item.id);
    try {
      const res = await recurringApi.apply(item.id);
      showToast({
        variant: 'success',
        title: 'Đã ghi giao dịch kỳ này',
        description: `${res.transaction.formatted_amount ?? formatCurrency(item.amount, currency)} · Kỳ kế tiếp: ${formatDate(res.recurring.next_due_date)}`,
      });
      bumpRevision();
      void refreshUnreadCount();
      await loadItems();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể ghi giao dịch định kỳ',
        description: extractApiError(err),
      });
    } finally {
      setApplyingId(null);
    }
  };

  const handleToggleActive = async (item: RecurringTransaction) => {
    try {
      await recurringApi.update(item.id, { is_active: !item.is_active });
      showToast({
        variant: 'info',
        title: item.is_active ? 'Đã tạm dừng lịch định kỳ' : 'Đã kích hoạt lại lịch định kỳ',
      });
      await loadItems();
    } catch (err) {
      showToast({ variant: 'error', title: extractApiError(err) });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await recurringApi.remove(deleteTarget.id);
      showToast({ variant: 'success', title: 'Đã xóa lịch định kỳ' });
      setDeleteTarget(null);
      await loadItems();
    } catch (err) {
      showToast({ variant: 'error', title: extractApiError(err) });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-12">
      <div className="min-w-0 space-y-4 lg:col-span-7">
        {error && <ErrorBanner message={error} onRetry={() => void loadItems()} />}

        {loading ? (
          <TableSkeleton rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="calendar-range"
            title="Chưa có hóa đơn / thu chi định kỳ"
            description="Lưu trước các khoản lặp lại như tiền trọ, điện nước, 4G, học phí hoặc trợ cấp hàng tháng để ghi sổ chỉ với 1 chạm."
          />
        ) : (
          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-hairline px-5 py-4">
              <h3 className="text-sm font-semibold text-ink">Lịch thu chi định kỳ</h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Nhấn “Ghi kỳ này” để tạo giao dịch thật và tự dời ngày đến hạn tiếp theo.
              </p>
            </div>
            <div className="divide-y divide-hairline">
              {items.map((item) => {
                const isExpense = item.type === 'expense';
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                      item.is_active ? '' : 'opacity-60'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isExpense ? 'bg-brand-soft text-brand-text' : 'bg-safe/10 text-safe'
                        }`}
                      >
                        <Icon name={item.category?.icon ?? 'calendar-range'} size={17} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-semibold text-ink">
                            {item.note || item.category?.name || 'Khoản định kỳ'}
                          </p>
                          <Badge tone={item.is_active ? 'brand' : 'neutral'}>
                            {FREQUENCY_LABELS[item.frequency]}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                          {item.category?.name} · Đến hạn: {formatDate(item.next_due_date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                      <span
                        className={`text-sm font-bold tabular-nums ${
                          isExpense ? 'text-exceeded' : 'text-safe'
                        }`}
                      >
                        {item.formatted_amount ??
                          `${isExpense ? '-' : '+'}${formatCurrency(item.amount, currency)}`}
                      </span>
                      <div className="flex items-center gap-1">
                        {item.is_active && (
                          <Button
                            variant="soft"
                            size="sm"
                            loading={applyingId === item.id}
                            onClick={() => void handleApply(item)}
                          >
                            Ghi kỳ này
                          </Button>
                        )}
                        <button
                          type="button"
                          title={item.is_active ? 'Tạm dừng' : 'Kích hoạt lại'}
                          aria-label={item.is_active ? 'Tạm dừng lịch định kỳ' : 'Kích hoạt lại lịch định kỳ'}
                          onClick={() => void handleToggleActive(item)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted hover:bg-subtle hover:text-ink"
                        >
                          <Icon name={item.is_active ? 'pause' : 'play'} size={14} forceLucide />
                        </button>
                        <button
                          type="button"
                          aria-label="Xóa lịch định kỳ"
                          onClick={() => setDeleteTarget(item)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted hover:bg-exceeded/10 hover:text-exceeded"
                        >
                          <Icon name="trash-2" size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>

      <Card padding="md" className="min-w-0 lg:col-span-5">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-ink">Thêm lịch định kỳ mới</h3>
            <p className="mt-0.5 text-xs text-ink-muted">Ví dụ: Tiền trọ 2tr mỗi tháng, Netflix 70k...</p>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl border border-hairline bg-subtle p-1">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  setCategoryId('');
                }}
                className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                  type === t ? 'bg-surface text-brand-text shadow-xs' : 'text-ink-secondary'
                }`}
              >
                {t === 'expense' ? 'Chi định kỳ' : 'Thu định kỳ'}
              </button>
            ))}
          </div>

          <Select
            id="rec-category"
            label="Danh mục"
            value={effectiveCategoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {filteredCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          <Input
            id="rec-amount"
            type="number"
            inputMode="decimal"
            step="any"
            min={MIN_FINANCIAL_AMOUNT}
            required
            label={`Số tiền (${currency})`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={currency === 'VND' ? '2000000' : '100'}
            className="tabular-nums"
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              id="rec-freq"
              label="Tần suất"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
            >
              <option value="monthly">Hàng tháng</option>
              <option value="weekly">Hàng tuần</option>
              <option value="daily">Hàng ngày</option>
            </Select>

            <Input
              id="rec-due"
              type="date"
              required
              label="Đến hạn kế tiếp"
              value={nextDueDate}
              onChange={(e) => setNextDueDate(e.target.value)}
              className="tabular-nums"
            />
          </div>

          <Input
            id="rec-note"
            type="text"
            maxLength={200}
            label="Ghi chú"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ví dụ: Tiền phòng trọ tháng"
          />

          {formError && (
            <p role="alert" className="rounded-xl border border-exceeded/30 bg-exceeded/5 px-3 py-2 text-xs text-exceeded">
              {formError}
            </p>
          )}

          <Button type="submit" variant="primary" size="md" leftIcon="plus" fullWidth loading={saving}>
            Thêm lịch định kỳ
          </Button>
        </form>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa lịch định kỳ?"
        description="Các giao dịch đã ghi nhận trước đó vẫn được giữ nguyên."
        confirmLabel="Xóa"
        danger
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
};
