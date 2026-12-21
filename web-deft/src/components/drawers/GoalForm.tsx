import React, { useState } from 'react';
import { MAX_FINANCIAL_AMOUNT, MIN_FINANCIAL_AMOUNT, type SavingsGoal } from '@shared/types';
import { savingsGoalsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { extractApiError, formatCurrency } from '@/utils/format';
import { Button, Input } from '@/components/ui';

interface GoalFormProps {
  goal?: SavingsGoal | null;
  onClose: () => void;
}

export const GoalForm: React.FC<GoalFormProps> = ({ goal, onClose }) => {
  const { user } = useAuth();
  const { bumpRevision } = useWorkspace();
  const { showToast } = useToast();
  const currency = user?.currency ?? 'VND';
  const isEditing = Boolean(goal);

  const [name, setName] = useState<string>(goal?.name ?? '');
  const [targetAmount, setTargetAmount] = useState<string>(goal ? String(goal.target_amount) : '');
  const [deadline, setDeadline] = useState<string>(goal?.deadline ? goal.deadline.slice(0, 10) : '');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Tên mục tiêu phải có ít nhất 2 ký tự.');
      return;
    }

    const parsedTarget = Number(targetAmount.replace(/,/g, '').trim());
    if (!Number.isFinite(parsedTarget) || parsedTarget < MIN_FINANCIAL_AMOUNT || parsedTarget > MAX_FINANCIAL_AMOUNT) {
      setError(`Số tiền mục tiêu phải nằm trong khoảng ${formatCurrency(MIN_FINANCIAL_AMOUNT, currency)} – ${formatCurrency(MAX_FINANCIAL_AMOUNT, currency)}.`);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: trimmedName,
        target_amount: parsedTarget,
        deadline: deadline || null,
      };
      if (isEditing && goal) {
        await savingsGoalsApi.update(goal.id, payload);
        showToast({ variant: 'success', title: 'Đã cập nhật mục tiêu tiết kiệm' });
      } else {
        await savingsGoalsApi.create(payload);
        showToast({ variant: 'success', title: 'Đã tạo mục tiêu tiết kiệm mới' });
      }
      bumpRevision();
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Không thể lưu mục tiêu tiết kiệm.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        <Input
          id="goal-name"
          type="text"
          required
          maxLength={100}
          label="Tên mục tiêu"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ví dụ: Quỹ dự phòng học kỳ, Mua laptop..."
        />

        <div>
          <label htmlFor="goal-target" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
            Số tiền mục tiêu ({currency})
          </label>
          <input
            id="goal-target"
            type="number"
            inputMode="decimal"
            step="any"
            min={MIN_FINANCIAL_AMOUNT}
            max={MAX_FINANCIAL_AMOUNT}
            required
            aria-invalid={Boolean(error) || undefined}
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            placeholder={currency === 'VND' ? '10000000' : '1000'}
            className="h-12 w-full rounded-xl border border-hairline bg-subtle/60 px-4 text-right text-xl font-bold tracking-tight text-ink tabular-nums transition-colors focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <Input
          id="goal-deadline"
          type="date"
          label="Hạn hoàn thành (tùy chọn)"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          className="tabular-nums"
        />

        {error && (
          <p role="alert" className="rounded-xl border border-exceeded/30 bg-exceeded/5 px-3.5 py-2.5 text-xs text-exceeded">
            {error}
          </p>
        )}
      </div>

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
          className="flex-1 sm:flex-none"
        >
          {submitting ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Tạo mục tiêu'}
        </Button>
      </div>
    </form>
  );
};
