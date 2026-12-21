import React, { useMemo, useState } from 'react';
import type { Category } from '@shared/types';
import { parseSmartTransactionInput } from '@shared/smartInput';
import { transactionsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { extractApiError, formatCurrency } from '@/utils/format';
import { Icon } from './Icon';

interface SmartQuickAddBarProps {
  categories: Category[];
  placeholder?: string;
}

export const SmartQuickAddBar: React.FC<SmartQuickAddBarProps> = ({
  categories,
  placeholder = 'Ghi nhanh: "cf 25k", "ăn trưa 45k hôm qua", "+2tr học bổng"...',
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { triggerCelebration } = useTheme();
  const { bumpRevision, refreshUnreadCount, openDrawer } = useWorkspace();
  const currency = user?.currency ?? 'VND';

  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const parsed = useMemo(() => {
    if (!value.trim()) return null;
    return parseSmartTransactionInput(value, categories);
  }, [value, categories]);

  const canSubmit = Boolean(parsed && parsed.amount && parsed.amount > 0 && parsed.categoryId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed) return;
    if (!parsed.amount || !parsed.categoryId) {
      showToast({
        title: 'Chưa nhận diện đủ thông tin',
        description: 'Ví dụ hợp lệ: "trà sữa 35k", "cơm trưa 45k hôm qua", "+1.5tr làm thêm".',
        variant: 'warning',
      });
      return;
    }

    setSubmitting(true);
    try {
      const created = await transactionsApi.create({
        type: parsed.type,
        amount: parsed.amount,
        category_id: parsed.categoryId,
        note: parsed.note || null,
        transaction_date: parsed.transactionDate,
      });
      showToast({
        title: parsed.type === 'expense' ? 'Đã ghi nhanh khoản chi' : 'Đã ghi nhanh khoản thu',
        description: `${created.formatted_amount ?? formatCurrency(parsed.amount, currency)} · ${
          parsed.categoryName ?? ''
        }`,
        variant: 'success',
      });
      if (parsed.type === 'income') triggerCelebration();
      setValue('');
      bumpRevision();
      void refreshUnreadCount();
    } catch (err) {
      showToast({
        title: 'Không thể ghi giao dịch nhanh',
        description: extractApiError(err),
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="card-elevated rounded-2xl border border-hairline bg-surface p-2.5 sm:p-3"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
          <Icon name="sparkles" size={16} />
        </span>
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          aria-label="Ô ghi nhanh giao dịch thông minh"
          className="h-9 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
        />
        <button
          type="submit"
          disabled={!canSubmit || submitting}
          className="skin-btn-primary inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45 sm:px-3.5"
        >
          <Icon name={submitting ? 'loader-2' : 'corner-down-left'} size={14} className={submitting ? 'animate-spin' : ''} forceLucide />
          <span className="hidden sm:inline">Ghi ngay</span>
        </button>
      </div>

      {parsed && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-hairline pt-2 text-[11px]">
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-semibold ${
              parsed.type === 'expense'
                ? 'bg-exceeded-bg text-exceeded'
                : 'bg-safe-bg text-safe'
            }`}
          >
            {parsed.type === 'expense' ? 'Chi tiêu' : 'Thu nhập'}
          </span>
          <span className="inline-flex items-center rounded-lg bg-subtle px-2 py-0.5 font-semibold text-ink tabular-nums">
            {parsed.amount ? formatCurrency(parsed.amount, currency) : 'Thiếu số tiền'}
          </span>
          {parsed.categoryName && (
            <span className="inline-flex items-center rounded-lg bg-brand-soft px-2 py-0.5 font-medium text-brand-text">
              {parsed.categoryName}
            </span>
          )}
          <span className="inline-flex items-center rounded-lg bg-subtle px-2 py-0.5 text-ink-secondary tabular-nums">
            {parsed.transactionDate}
          </span>
          {parsed.note && (
            <span className="truncate text-ink-muted">“{parsed.note}”</span>
          )}
          <button
            type="button"
            onClick={() =>
              openDrawer({
                type: 'transaction',
                defaultType: parsed.type,
              })
            }
            className="ml-auto font-medium text-brand-text hover:underline"
          >
            Mở form đầy đủ
          </button>
        </div>
      )}
    </form>
  );
};
