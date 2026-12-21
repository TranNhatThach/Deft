import React, { useEffect, useState } from 'react';
import { MAX_FINANCIAL_AMOUNT, MIN_FINANCIAL_AMOUNT } from '@shared/types';
import { budgetPeriodsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { extractApiError, formatCurrency, toDateInputValue } from '@/utils/format';
import { Icon } from '@/components/Icon';
import { Button, Dialog, Input } from '@/components/ui';

interface CreatePeriodModalProps {
  open: boolean;
  hasOpenPeriod: boolean;
  onClose: () => void;
  onCreated: (periodId: string) => void;
}

function getDefaultMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { start: toDateInputValue(start), end: toDateInputValue(end) };
}

export const CreatePeriodModal: React.FC<CreatePeriodModalProps> = ({
  open,
  hasOpenPeriod,
  onClose,
  onCreated,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency ?? 'VND';
  const defaults = getDefaultMonthRange();

  const [startDate, setStartDate] = useState<string>(defaults.start);
  const [endDate, setEndDate] = useState<string>(defaults.end);
  const [totalLimit, setTotalLimit] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    const nextDefaults = getDefaultMonthRange();
    setStartDate(nextDefaults.start);
    setEndDate(nextDefaults.end);
    setTotalLimit('');
    setError('');
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedLimit = Number(totalLimit.replace(/,/g, '').trim());
    if (!Number.isFinite(parsedLimit) || parsedLimit < MIN_FINANCIAL_AMOUNT || parsedLimit > MAX_FINANCIAL_AMOUNT) {
      setError(`Tổng hạn mức phải nằm trong khoảng ${formatCurrency(MIN_FINANCIAL_AMOUNT, currency)} – ${formatCurrency(MAX_FINANCIAL_AMOUNT, currency)}.`);
      return;
    }
    if (!startDate || !endDate || endDate <= startDate) {
      setError('Ngày kết thúc phải sau ngày bắt đầu.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await budgetPeriodsApi.create({
        start_date: startDate,
        end_date: endDate,
        total_limit: parsedLimit,
      });
      showToast({
        variant: 'success',
        title: 'Đã tạo kỳ ngân sách mới',
        description: hasOpenPeriod ? 'Kỳ cũ đang mở đã được đóng tự động.' : undefined,
      });
      setTotalLimit('');
      onCreated(created.id);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Không thể tạo kỳ ngân sách.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      title="Tạo kỳ ngân sách mới"
      description="Thiết lập khoảng thời gian và tổng hạn mức chi tiêu cho kỳ."
      onClose={onClose}
      closeDisabled={submitting}
      titleId="create-period-title"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {hasOpenPeriod && (
          <div className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning/10 px-3.5 py-2.5 text-xs text-ink">
            <Icon name="alert-triangle" size={15} className="mt-0.5 shrink-0 text-warning" />
            <span>
              Kỳ ngân sách đang mở hiện tại sẽ được <strong>đóng tự động</strong> khi bạn tạo kỳ mới. Lịch sử giao dịch và hạn mức cũ vẫn được giữ nguyên.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            id="period-start"
            type="date"
            required
            label="Ngày bắt đầu"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="tabular-nums"
          />
          <Input
            id="period-end"
            type="date"
            required
            label="Ngày kết thúc"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="period-limit" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
            Tổng hạn mức kỳ ({currency})
          </label>
          <input
            id="period-limit"
            type="number"
            inputMode="decimal"
            step="any"
            min={MIN_FINANCIAL_AMOUNT}
            max={MAX_FINANCIAL_AMOUNT}
            required
            aria-invalid={Boolean(error) || undefined}
            value={totalLimit}
            onChange={(e) => setTotalLimit(e.target.value)}
            placeholder={currency === 'VND' ? '5000000' : '500'}
            className="h-12 w-full rounded-xl border border-hairline bg-subtle/60 px-4 text-right text-xl font-bold tracking-tight text-ink tabular-nums transition-colors focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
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
          <Button type="submit" variant="primary" size="md" leftIcon="plus" loading={submitting} className="w-full sm:w-auto">
            {submitting ? 'Đang tạo...' : 'Tạo kỳ mới'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
