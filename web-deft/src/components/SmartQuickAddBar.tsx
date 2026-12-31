import React, { useEffect, useMemo, useState } from 'react';
import type { Category } from '@shared/types';
import { parseSmartTransactionInput } from '@shared/smartInput';
import { transactionsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { extractApiError, formatCurrency, toDateInputValue } from '@/utils/format';
import { Icon } from './Icon';
import { MoneyAmount } from './ui/MoneyAmount';

interface SmartQuickAddBarProps {
  categories: Category[];
  placeholder?: string;
}

const SAMPLE_PROMPTS = [
  'cf 25k',
  'ăn trưa 45k hôm qua',
  '+500k làm thêm',
] as const;

function getRelativeYmd(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return toDateInputValue(date);
}

function formatFriendlyDateChip(ymd: string, todayYmd: string, yesterdayYmd: string): string {
  if (ymd === todayYmd) return 'Hôm nay';
  if (ymd === yesterdayYmd) return 'Hôm qua';
  return ymd;
}

export const SmartQuickAddBar: React.FC<SmartQuickAddBarProps> = ({
  categories,
  placeholder = 'Ghi nhanh: "cf 25k", "ăn trưa 45k hôm qua", "+2tr học bổng"...',
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const themeCtx = useOptionalTheme();
  const { bumpRevision, refreshUnreadCount, openDrawer } = useWorkspace();
  const currency = user?.currency ?? 'VND';

  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [focused, setFocused] = useState(false);
  const [typeOverride, setTypeOverride] = useState<'expense' | 'income' | null>(null);
  const [categoryIdOverride, setCategoryIdOverride] = useState<string | null>(null);
  const [dateOverride, setDateOverride] = useState<string | null>(null);

  const resetOverrides = () => {
    setTypeOverride(null);
    setCategoryIdOverride(null);
    setDateOverride(null);
  };

  useEffect(() => {
    if (!value.trim()) {
      resetOverrides();
    }
  }, [value]);

  const parsed = useMemo(() => {
    if (!value.trim()) return null;
    return parseSmartTransactionInput(value, categories);
  }, [value, categories]);

  const effectiveType: 'expense' | 'income' =
    typeOverride ?? parsed?.type ?? 'expense';

  const typeCategories = useMemo(
    () => categories.filter((c) => c.type === effectiveType),
    [categories, effectiveType],
  );

  const effectiveCategory = useMemo(() => {
    if (!parsed) return null;
    if (categoryIdOverride) {
      const overridden = typeCategories.find((c) => c.id === categoryIdOverride);
      if (overridden) return overridden;
    }
    if (parsed.categoryId) {
      const fromParsed = typeCategories.find((c) => c.id === parsed.categoryId);
      if (fromParsed) return fromParsed;
    }
    return typeCategories[0] ?? null;
  }, [categoryIdOverride, parsed, typeCategories]);

  const todayYmd = getRelativeYmd(0);
  const yesterdayYmd = getRelativeYmd(-1);
  const effectiveDate = dateOverride ?? parsed?.transactionDate ?? todayYmd;

  const canSubmit = Boolean(
    parsed && parsed.amount && parsed.amount > 0 && effectiveCategory?.id,
  );

  const handleToggleType = () => {
    const nextType: 'expense' | 'income' =
      effectiveType === 'expense' ? 'income' : 'expense';
    setTypeOverride(nextType);
    if (categoryIdOverride) {
      const stillValid = categories.some(
        (c) => c.id === categoryIdOverride && c.type === nextType,
      );
      if (!stillValid) setCategoryIdOverride(null);
    }
  };

  const handleToggleDate = () => {
    setDateOverride(effectiveDate === todayYmd ? yesterdayYmd : todayYmd);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed) return;
    if (!parsed.amount || !effectiveCategory?.id) {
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
        type: effectiveType,
        amount: parsed.amount,
        category_id: effectiveCategory.id,
        note: parsed.note || null,
        transaction_date: effectiveDate,
      });
      showToast({
        title: effectiveType === 'expense' ? 'Đã ghi nhanh khoản chi' : 'Đã ghi nhanh khoản thu',
        description: `${created.formatted_amount ?? formatCurrency(parsed.amount, currency)} · ${
          effectiveCategory.name
        }`,
        variant: 'success',
      });
      if (effectiveType === 'income') themeCtx?.triggerCelebration();
      setValue('');
      resetOverrides();
      bumpRevision();
      void refreshUnreadCount?.();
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
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          aria-label="Ô ghi nhanh giao dịch thông minh"
          className="h-9 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
        />
        <button
          type="submit"
          disabled={!canSubmit || submitting}
          className="skin-btn-primary inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45 sm:px-3.5"
        >
          <Icon
            name={submitting ? 'loader-2' : 'corner-down-left'}
            size={14}
            className={submitting ? 'animate-spin' : ''}
            forceLucide
          />
          <span className="hidden sm:inline">Ghi ngay</span>
        </button>
      </div>

      {!parsed && focused && (
        <div
          aria-label="Gợi ý nhập nhanh"
          className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-hairline pt-2 text-[11px]"
        >
          <span className="text-ink-muted">Thử nhanh:</span>
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setValue(sample)}
              className="rounded-lg border border-hairline bg-subtle px-2 py-0.5 font-medium text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand-text"
            >
              {sample}
            </button>
          ))}
        </div>
      )}

      {parsed && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-hairline pt-2 text-[11px]">
          <button
            type="button"
            aria-label="Đổi loại giao dịch"
            onClick={handleToggleType}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-semibold transition-colors ${
              effectiveType === 'expense'
                ? 'bg-exceeded-bg text-exceeded hover:opacity-85'
                : 'bg-safe-bg text-safe hover:opacity-85'
            }`}
          >
            <Icon
              name={effectiveType === 'expense' ? 'arrow-up-right' : 'arrow-down-left'}
              size={12}
              forceLucide
            />
            {effectiveType === 'expense' ? 'Chi tiêu' : 'Thu nhập'}
          </button>

          <span className="inline-flex items-center rounded-lg bg-subtle px-2 py-0.5 font-semibold tabular-nums">
            {parsed.amount ? (
              <MoneyAmount
                amount={parsed.amount}
                currency={currency}
                tone={effectiveType === 'income' ? 'income' : 'neutral'}
                sign={effectiveType === 'income' ? '+' : 'none'}
                className="text-[11px] font-semibold"
              />
            ) : (
              <span className="text-warning">Thiếu số tiền</span>
            )}
          </span>

          {typeCategories.length > 0 && (
            <label className="inline-flex items-center rounded-lg bg-brand-soft text-brand-text">
              <select
                aria-label="Chọn danh mục nhanh"
                value={effectiveCategory?.id ?? ''}
                onChange={(e) => setCategoryIdOverride(e.target.value)}
                className="cursor-pointer rounded-lg bg-transparent py-0.5 pl-2 pr-1.5 text-[11px] font-medium text-brand-text focus:outline-none focus:ring-1 focus:ring-brand-border"
              >
                {typeCategories.map((cat) => (
                  <option key={cat.id} value={cat.id} className="bg-surface text-ink">
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            aria-label="Đổi ngày giao dịch nhanh"
            onClick={handleToggleDate}
            className="inline-flex items-center gap-1 rounded-lg bg-subtle px-2 py-0.5 text-ink-secondary tabular-nums transition-colors hover:bg-brand-soft hover:text-brand-text"
          >
            <Icon name="calendar" size={11} forceLucide />
            {formatFriendlyDateChip(effectiveDate, todayYmd, yesterdayYmd)}
          </button>

          {parsed.note && (
            <span className="max-w-[180px] truncate text-ink-muted">“{parsed.note}”</span>
          )}

          <button
            type="button"
            onClick={() =>
              openDrawer({
                type: 'transaction',
                defaultType: effectiveType,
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
