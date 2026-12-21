import React, { useEffect, useMemo, useState } from 'react';
import {
  MAX_FINANCIAL_AMOUNT,
  MIN_FINANCIAL_AMOUNT,
  type SavingsGoal,
} from '@shared/types';
import { savingsGoalsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { extractApiError, formatCurrency } from '@/utils/format';
import { Button, Dialog, Select } from '@/components/ui';

interface TopUpGoalModalProps {
  goal: SavingsGoal | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const TopUpGoalModal: React.FC<TopUpGoalModalProps> = ({
  goal,
  onClose,
  onSuccess,
}) => {
  const { user } = useAuth();
  const { categories } = useWorkspace();
  const themeCtx = useOptionalTheme();
  const { showToast } = useToast();
  const currency = user?.currency ?? 'VND';

  const [mode, setMode] = useState<'topup' | 'withdraw'>('topup');
  const [amount, setAmount] = useState<string>('');
  const [recordTx, setRecordTx] = useState<boolean>(false);
  const [categoryId, setCategoryId] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const txType = mode === 'topup' ? 'expense' : 'income';
  const eligibleCategories = useMemo(
    () => (categories ?? []).filter((c) => c.type === txType),
    [categories, txType],
  );
  const effectiveCategoryId = eligibleCategories.some((c) => c.id === categoryId)
    ? categoryId
    : eligibleCategories[0]?.id ?? '';

  useEffect(() => {
    if (!goal) return;
    setMode('topup');
    setAmount('');
    setRecordTx(false);
    setCategoryId('');
    setError('');
  }, [goal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal) return;
    setError('');

    const parsed = Number(amount.replace(/,/g, '').trim());
    if (!Number.isFinite(parsed) || parsed < MIN_FINANCIAL_AMOUNT || parsed > MAX_FINANCIAL_AMOUNT) {
      setError(
        `Số tiền phải nằm trong khoảng ${formatCurrency(MIN_FINANCIAL_AMOUNT, currency)} – ${formatCurrency(MAX_FINANCIAL_AMOUNT, currency)}.`,
      );
      return;
    }
    if (mode === 'withdraw' && parsed > goal.saved_amount) {
      setError(`Số tiền rút không được vượt quá ${formatCurrency(goal.saved_amount, currency)}.`);
      return;
    }
    if (recordTx && !effectiveCategoryId) {
      setError(`Vui lòng tạo ít nhất 1 danh mục ${txType === 'expense' ? 'chi tiêu' : 'thu nhập'} trước.`);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        amount: parsed,
        ...(recordTx ? { record_transaction: true, category_id: effectiveCategoryId } : {}),
      };
      if (mode === 'topup') {
        await savingsGoalsApi.topUp(goal.id, payload);
        showToast({
          variant: 'success',
          title: `Đã nạp vào "${goal.name}"`,
          description: `+${formatCurrency(parsed, currency)}${recordTx ? ' · Đã ghi giao dịch chi' : ''}`,
        });
        themeCtx?.triggerCelebration();
      } else {
        await savingsGoalsApi.withdraw(goal.id, payload);
        showToast({
          variant: 'info',
          title: `Đã rút từ "${goal.name}"`,
          description: `-${formatCurrency(parsed, currency)}${recordTx ? ' · Đã ghi giao dịch thu' : ''}`,
        });
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(
        extractApiError(
          err,
          mode === 'topup' ? 'Không thể nạp tiền vào mục tiêu.' : 'Không thể rút tiền từ mục tiêu.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isZeroDecimal = currency === 'VND' || currency === 'JPY';
  const presets = isZeroDecimal
    ? [
        { label: '100k', value: '100000' },
        { label: '200k', value: '200000' },
        { label: '500k', value: '500000' },
        { label: '1tr', value: '1000000' },
      ]
    : [
        { label: '10', value: '10' },
        { label: '25', value: '25' },
        { label: '50', value: '50' },
        { label: '100', value: '100' },
      ];

  return (
    <Dialog
      open={Boolean(goal)}
      title={mode === 'topup' ? 'Nạp tiền vào mục tiêu' : 'Rút tiền từ mục tiêu'}
      description={goal?.name}
      onClose={onClose}
      closeDisabled={submitting}
      maxWidthClass="max-w-sm"
      titleId="topup-goal-title"
    >
      {goal && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-hairline bg-subtle p-1">
            <button
              type="button"
              onClick={() => {
                setMode('topup');
                setError('');
              }}
              className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'topup'
                  ? 'bg-surface text-brand-text shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Nạp tiền
            </button>
            <button
              type="button"
              disabled={goal.saved_amount <= 0}
              onClick={() => {
                setMode('withdraw');
                setError('');
              }}
              className={`h-8 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 ${
                mode === 'withdraw'
                  ? 'bg-surface text-exceeded shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Rút tiền
            </button>
          </div>

          <div className="rounded-xl border border-hairline bg-subtle/60 px-3.5 py-3 text-xs text-ink-secondary tabular-nums">
            <div className="flex justify-between">
              <span>Đã tích lũy</span>
              <strong className="text-ink">{formatCurrency(goal.saved_amount, currency)}</strong>
            </div>
            <div className="mt-1.5 flex justify-between">
              <span>Còn thiếu</span>
              <strong className="text-brand-text">
                {formatCurrency(Math.max(0, goal.remaining_amount), currency)}
              </strong>
            </div>
          </div>

          <div>
            <label htmlFor="topup-amount" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
              Số tiền {mode === 'topup' ? 'nạp thêm' : 'rút ra'} ({currency})
            </label>
            <input
              id="topup-amount"
              type="number"
              inputMode="decimal"
              step="any"
              min={MIN_FINANCIAL_AMOUNT}
              max={mode === 'withdraw' ? goal.saved_amount : MAX_FINANCIAL_AMOUNT}
              required
              aria-invalid={Boolean(error) || undefined}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={currency === 'VND' ? '200000' : '50'}
              className="h-12 w-full rounded-xl border border-hairline bg-subtle/60 px-4 text-right text-xl font-bold tracking-tight text-ink tabular-nums transition-colors focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {presets.map((preset) => {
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
                        : 'border-hairline bg-subtle/60 text-ink-secondary hover:border-brand-border hover:bg-brand-soft/60 hover:text-brand-text'
                    }`}
                  >
                    {mode === 'topup' ? '+' : '-'}
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Sync with Real Transaction */}
          <div className="space-y-2.5 rounded-xl border border-hairline bg-subtle/40 p-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={recordTx}
                onChange={(e) => setRecordTx(e.target.checked)}
                className="h-4 w-4 rounded accent-brand"
              />
              <span>
                Đồng thời ghi giao dịch {mode === 'topup' ? 'chi tiêu' : 'thu nhập'}
              </span>
            </label>
            {recordTx && (
              <Select
                id="goal-tx-category"
                label={`Danh mục ${mode === 'topup' ? 'chi' : 'thu'}`}
                value={effectiveCategoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {eligibleCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-exceeded/30 bg-exceeded/5 px-3.5 py-2.5 text-xs text-exceeded">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button variant="secondary" size="md" disabled={submitting} onClick={onClose} className="w-full sm:w-auto">
              Hủy
            </Button>
            <Button
              type="submit"
              variant={mode === 'withdraw' ? 'danger' : 'primary'}
              size="md"
              leftIcon={mode === 'topup' ? 'plus' : 'arrow-down-left'}
              loading={submitting}
              className="w-full sm:w-auto"
            >
              {submitting
                ? 'Đang xử lý...'
                : mode === 'topup'
                  ? 'Xác nhận nạp'
                  : 'Xác nhận rút'}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
};
