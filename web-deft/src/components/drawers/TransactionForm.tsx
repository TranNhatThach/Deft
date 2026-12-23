import React, { useEffect, useMemo, useState } from 'react';
import { MAX_FINANCIAL_AMOUNT, MIN_FINANCIAL_AMOUNT, type Transaction } from '@shared/types';
import { transactionsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { extractApiError, formatCurrency, toDateInputValue } from '@/utils/format';
import { compressReceiptImage } from '@/utils/receipt';
import { Icon } from '@/components/Icon';
import { Button, Textarea } from '@/components/ui';

interface TransactionFormProps {
  transaction?: Transaction | null;
  defaultType?: 'expense' | 'income';
  onClose: () => void;
}

function getYesterdayValue(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toDateInputValue(d);
}

export const TransactionForm: React.FC<TransactionFormProps> = ({
  transaction,
  defaultType = 'expense',
  onClose,
}) => {
  const { user } = useAuth();
  const themeCtx = useOptionalTheme();
  const { categories, bumpRevision, refreshUnreadCount } = useWorkspace();
  const { showToast } = useToast();
  const currency = user?.currency ?? 'VND';

  const isEditing = Boolean(transaction);
  const [type, setType] = useState<'expense' | 'income'>(transaction?.type ?? defaultType);
  const [amount, setAmount] = useState<string>(transaction ? String(transaction.amount) : '');
  const [transactionDate, setTransactionDate] = useState<string>(
    transaction?.transaction_date ? transaction.transaction_date.slice(0, 10) : toDateInputValue(),
  );
  const [note, setNote] = useState<string>(transaction?.note ?? '');
  const needsLazyReceipt = Boolean(
    transaction?.has_receipt && transaction.receipt_image === undefined,
  );
  const [receiptImage, setReceiptImage] = useState<string | null>(
    transaction?.receipt_image ?? null,
  );
  const [receiptDirty, setReceiptDirty] = useState<boolean>(!needsLazyReceipt);
  const [loadingReceipt, setLoadingReceipt] = useState<boolean>(needsLazyReceipt);
  const [receiptLoadFailed, setReceiptLoadFailed] = useState<boolean>(false);
  const [compressingReceipt, setCompressingReceipt] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!transaction || !needsLazyReceipt) return;
    let active = true;
    setLoadingReceipt(true);
    setReceiptLoadFailed(false);
    transactionsApi
      .getById(transaction.id)
      .then((full) => {
        if (!active) return;
        setReceiptImage(full.receipt_image ?? null);
        setReceiptDirty(true);
      })
      .catch(() => {
        if (!active) return;
        setReceiptLoadFailed(true);
      })
      .finally(() => {
        if (active) setLoadingReceipt(false);
      });
    return () => {
      active = false;
    };
  }, [transaction, needsLazyReceipt]);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );

  const [categoryId, setCategoryId] = useState<string>(() => {
    if (transaction?.category_id) return transaction.category_id;
    return filteredCategories[0]?.id ?? '';
  });

  const effectiveCategoryId = filteredCategories.some((c) => c.id === categoryId)
    ? categoryId
    : filteredCategories[0]?.id ?? '';

  const isZeroDecimal = currency === 'VND' || currency === 'JPY';
  const amountPresets = isZeroDecimal
    ? [
        { label: '25k', value: '25000' },
        { label: '50k', value: '50000' },
        { label: '100k', value: '100000' },
        { label: '200k', value: '200000' },
        { label: '500k', value: '500000' },
      ]
    : [
        { label: '5', value: '5' },
        { label: '15', value: '15' },
        { label: '30', value: '30' },
        { label: '50', value: '50' },
        { label: '100', value: '100' },
      ];

  const todayValue = toDateInputValue();
  const yesterdayValue = getYesterdayValue();

  const handleTypeChange = (next: 'expense' | 'income') => {
    setType(next);
    const first = categories.find((c) => c.type === next);
    setCategoryId(first?.id ?? '');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedAmount = Number(amount.replace(/,/g, '').trim());
    if (!Number.isFinite(parsedAmount) || parsedAmount < MIN_FINANCIAL_AMOUNT || parsedAmount > MAX_FINANCIAL_AMOUNT) {
      setError(`Số tiền phải nằm trong khoảng ${formatCurrency(MIN_FINANCIAL_AMOUNT, currency)} – ${formatCurrency(MAX_FINANCIAL_AMOUNT, currency)}.`);
      return;
    }
    if (!effectiveCategoryId) {
      setError(`Vui lòng tạo ít nhất một danh mục ${type === 'expense' ? 'chi tiêu' : 'thu nhập'} trước.`);
      return;
    }
    if (!transactionDate) {
      setError('Vui lòng chọn ngày giao dịch.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        category_id: effectiveCategoryId,
        amount: parsedAmount,
        type,
        note: note.trim() || null,
        // Avoid overwriting an existing receipt if lazy preview is still loading or failed
        ...(receiptDirty ? { receipt_image: receiptImage } : {}),
        transaction_date: transactionDate,
      };
      if (isEditing && transaction) {
        await transactionsApi.update(transaction.id, payload);
        showToast({ variant: 'success', title: 'Đã cập nhật giao dịch' });
      } else {
        await transactionsApi.create(payload);
        showToast({
          variant: 'success',
          title: type === 'expense' ? 'Đã ghi nhận chi tiêu' : 'Đã ghi nhận thu nhập',
          description: formatCurrency(parsedAmount, currency),
        });
        if (type === 'income') {
          themeCtx?.triggerCelebration();
        }
      }
      bumpRevision();
      void refreshUnreadCount();
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Không thể lưu giao dịch.'));
    } finally {
      setSubmitting(false);
    }
  };

  const numericPreview = Number(amount.replace(/,/g, '').trim());
  const showPreview = Number.isFinite(numericPreview) && numericPreview > 0;

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {/* Type Segmented Control */}
        <div
          role="radiogroup"
          aria-label="Loại giao dịch"
          className="grid grid-cols-2 gap-1 rounded-xl border border-hairline bg-subtle p-1"
        >
          {(['expense', 'income'] as const).map((option) => {
            const active = type === option;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => handleTypeChange(option)}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? option === 'expense'
                      ? 'bg-surface text-exceeded shadow-xs ring-1 ring-exceeded/25'
                      : 'bg-surface text-safe shadow-xs ring-1 ring-safe/25'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <Icon
                  name={option === 'expense' ? 'arrow-up-right' : 'arrow-down-left'}
                  size={15}
                />
                {option === 'expense' ? 'Chi tiêu' : 'Thu nhập'}
              </button>
            );
          })}
        </div>

        {/* Fast Amount Entry + Quick Presets */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="txn-amount" className="text-xs font-semibold text-ink-secondary">
              Số tiền ({currency})
            </label>
            {showPreview && (
              <span className="text-xs font-medium text-ink-muted tabular-nums">
                {formatCurrency(numericPreview, currency)}
              </span>
            )}
          </div>
          <div className="relative">
            <input
              id="txn-amount"
              type="number"
              inputMode="decimal"
              step="any"
              min={MIN_FINANCIAL_AMOUNT}
              max={MAX_FINANCIAL_AMOUNT}
              required
              aria-invalid={Boolean(error) || undefined}
              autoFocus={!isEditing}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError('');
              }}
              placeholder={currency === 'VND' ? '50000' : '15.00'}
              className={`h-13 w-full rounded-xl border border-hairline bg-subtle/60 pl-4 pr-14 text-right text-2xl font-bold tracking-tight tabular-nums transition-colors focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/15 ${
                type === 'expense' ? 'text-exceeded' : 'text-safe'
              }`}
            />
            <span
              className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold ${
                type === 'expense' ? 'text-exceeded/75' : 'text-safe/75'
              }`}
            >
              {currency}
            </span>
          </div>

          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {amountPresets.map((preset) => {
              const active = amount === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => {
                    setAmount(preset.value);
                    setError('');
                  }}
                  className={`h-8 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                    active
                      ? 'border-brand bg-brand-soft text-brand-text'
                      : 'border-hairline bg-subtle/50 text-ink-secondary hover:border-brand-border hover:bg-brand-soft/60 hover:text-brand-text'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Picker Grid */}
        <div>
          <p className="mb-2 block text-xs font-semibold text-ink-secondary">Danh mục</p>
          {filteredCategories.length === 0 ? (
            <p className="rounded-xl border border-dashed border-hairline bg-subtle px-3.5 py-3 text-xs text-ink-muted">
              Chưa có danh mục {type === 'expense' ? 'chi tiêu' : 'thu nhập'}. Hãy thêm trong mục Ngân sách → Danh mục.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {filteredCategories.map((cat) => {
                const active = cat.id === effectiveCategoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategoryId(cat.id)}
                    className={`flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                      active
                        ? 'border-brand bg-brand-soft font-semibold text-brand-text ring-1 ring-brand-border/60'
                        : 'border-hairline bg-subtle/40 font-medium text-ink-secondary hover:border-brand-border/60 hover:bg-subtle hover:text-ink'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        active ? 'bg-brand text-white' : 'bg-surface text-ink-muted'
                      }`}
                    >
                      <Icon name={cat.icon ?? 'tag'} size={14} />
                    </span>
                    <span className="truncate">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Date Picker + Quick Date Chips */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="txn-date" className="text-xs font-semibold text-ink-secondary">
              Ngày giao dịch
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTransactionDate(todayValue)}
                className={`rounded-lg px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  transactionDate === todayValue
                    ? 'bg-brand-soft text-brand-text'
                    : 'bg-subtle text-ink-muted hover:text-ink'
                }`}
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => setTransactionDate(yesterdayValue)}
                className={`rounded-lg px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  transactionDate === yesterdayValue
                    ? 'bg-brand-soft text-brand-text'
                    : 'bg-subtle text-ink-muted hover:text-ink'
                }`}
              >
                Hôm qua
              </button>
            </div>
          </div>
          <input
            id="txn-date"
            type="date"
            required
            value={transactionDate}
            onChange={(e) => setTransactionDate(e.target.value)}
            className="h-11 w-full rounded-xl border border-hairline bg-subtle/60 px-3.5 text-sm text-ink tabular-nums transition-colors focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        {/* Note */}
        <Textarea
          id="txn-note"
          label="Ghi chú (tùy chọn)"
          rows={2}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ví dụ: Cơm trưa căn-tin, gửi xe, mua giáo trình..."
        />

        {/* Optional Compressed Receipt Image Attachment */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-secondary">
              Ảnh hóa đơn (tùy chọn)
            </span>
            {receiptImage && (
              <button
                type="button"
                onClick={() => {
                  setReceiptImage(null);
                  setReceiptDirty(true);
                }}
                className="text-[11px] font-semibold text-exceeded hover:underline"
              >
                Gỡ ảnh
              </button>
            )}
          </div>
          {loadingReceipt ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-hairline bg-subtle/40 px-3 py-5 text-xs text-ink-muted">
              <Icon name="loader-2" size={15} className="animate-spin" forceLucide />
              <span>Đang tải ảnh hóa đơn...</span>
            </div>
          ) : receiptImage ? (
            <div className="relative overflow-hidden rounded-xl border border-hairline bg-subtle/40 p-2">
              <img
                src={receiptImage}
                alt="Ảnh hóa đơn đính kèm"
                className="max-h-40 w-full rounded-lg object-contain"
              />
            </div>
          ) : (
            <>
              {receiptLoadFailed && (
                <p className="text-[11px] text-warning">
                  Không tải được ảnh hóa đơn cũ (ảnh vẫn được giữ nguyên nếu bạn không thay ảnh mới).
                </p>
              )}
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-hairline bg-subtle/40 px-3 py-3 text-xs font-medium text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-soft/40 hover:text-brand-text">
                <Icon name={compressingReceipt ? 'loader-2' : 'image'} size={15} className={compressingReceipt ? 'animate-spin' : ''} forceLucide />
                <span>{compressingReceipt ? 'Đang nén ảnh...' : 'Đính kèm ảnh JPG/PNG/WebP (tự nén nhẹ)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={compressingReceipt}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    setCompressingReceipt(true);
                    setError('');
                    try {
                      const compressed = await compressReceiptImage(file);
                      setReceiptImage(compressed);
                      setReceiptDirty(true);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Không thể xử lý ảnh hóa đơn.');
                    } finally {
                      setCompressingReceipt(false);
                    }
                  }}
                />
              </label>
            </>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-exceeded/30 bg-exceeded/5 px-3.5 py-2.5 text-xs text-exceeded"
          >
            <Icon name="alert-circle" size={14} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Sticky Footer Actions */}
      <div className="flex items-center justify-end gap-2.5 border-t border-hairline bg-surface px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
        <Button variant="secondary" size="md" onClick={onClose} disabled={submitting}>
          Hủy
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="md"
          leftIcon="check"
          loading={submitting}
          disabled={filteredCategories.length === 0}
          className="flex-1 sm:flex-none"
        >
          {submitting ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Ghi giao dịch'}
        </Button>
      </div>
    </form>
  );
};
