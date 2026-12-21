import React, { useMemo, useState } from 'react';
import { MAX_FINANCIAL_AMOUNT, MIN_FINANCIAL_AMOUNT, type Budget } from '@shared/types';
import { budgetPeriodsApi, budgetsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { extractApiError, formatCurrency } from '@/utils/format';
import { Icon } from '@/components/Icon';
import { Button, Select } from '@/components/ui';

interface BudgetFormProps {
  budgetPeriodId: string;
  budget?: Budget | null;
  existingCategoryIds?: string[];
  onClose: () => void;
}

export const BudgetForm: React.FC<BudgetFormProps> = ({
  budgetPeriodId,
  budget,
  existingCategoryIds = [],
  onClose,
}) => {
  const { user } = useAuth();
  const { categories, bumpRevision } = useWorkspace();
  const { showToast } = useToast();
  const currency = user?.currency ?? 'VND';
  const isEditing = Boolean(budget);

  const availableCategories = useMemo(() => {
    const expenseCategories = categories.filter((c) => c.type === 'expense');
    if (isEditing) return expenseCategories;
    const used = new Set(existingCategoryIds);
    return expenseCategories.filter((c) => !used.has(c.id));
  }, [categories, existingCategoryIds, isEditing]);

  const [categoryId, setCategoryId] = useState<string>(
    budget?.category_id ?? availableCategories[0]?.id ?? '',
  );
  const [limitAmount, setLimitAmount] = useState<string>(
    budget ? String(budget.limit_amount) : '',
  );
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const selectedCategoryId = isEditing
    ? budget!.category_id
    : availableCategories.some((c) => c.id === categoryId)
      ? categoryId
      : availableCategories[0]?.id ?? '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedLimit = Number(limitAmount.replace(/,/g, '').trim());
    if (!Number.isFinite(parsedLimit) || parsedLimit < MIN_FINANCIAL_AMOUNT || parsedLimit > MAX_FINANCIAL_AMOUNT) {
      setError(`Hạn mức phải nằm trong khoảng ${formatCurrency(MIN_FINANCIAL_AMOUNT, currency)} – ${formatCurrency(MAX_FINANCIAL_AMOUNT, currency)}.`);
      return;
    }
    if (!selectedCategoryId) {
      setError('Không còn danh mục chi tiêu chưa gán hạn mức.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing && budget) {
        await budgetsApi.update(budget.id, { limit_amount: parsedLimit });
        showToast({ variant: 'success', title: 'Đã cập nhật hạn mức danh mục' });
      } else {
        await budgetPeriodsApi.upsertBudget(budgetPeriodId, {
          category_id: selectedCategoryId,
          limit_amount: parsedLimit,
        });
        showToast({ variant: 'success', title: 'Đã thêm ngân sách danh mục' });
      }
      bumpRevision();
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Không thể lưu hạn mức ngân sách.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        <div>
          {isEditing ? (
            <>
              <span className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                Danh mục chi tiêu
              </span>
              <div className="flex h-11 items-center gap-2.5 rounded-xl border border-hairline bg-subtle/60 px-3.5 text-sm font-medium text-ink">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-soft text-brand-text">
                  <Icon name={budget?.category?.icon ?? 'tag'} size={15} />
                </span>
                <span>
                  {budget?.category?.name ??
                    categories.find((c) => c.id === budget?.category_id)?.name ??
                    'Danh mục'}
                </span>
              </div>
            </>
          ) : availableCategories.length === 0 ? (
            <p className="rounded-xl border border-dashed border-hairline bg-subtle px-3.5 py-3 text-xs text-ink-muted">
              Tất cả danh mục chi tiêu đều đã có hạn mức trong kỳ này. Tạo thêm danh mục mới tại trang Ngân sách.
            </p>
          ) : (
            <Select
              id="budget-category"
              label="Danh mục chi tiêu"
              value={selectedCategoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {availableCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
          )}
        </div>

        <div>
          <label htmlFor="budget-limit" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
            Hạn mức chi tiêu ({currency})
          </label>
          <input
            id="budget-limit"
            type="number"
            inputMode="decimal"
            step="any"
            min={MIN_FINANCIAL_AMOUNT}
            max={MAX_FINANCIAL_AMOUNT}
            required
            aria-invalid={Boolean(error) || undefined}
            value={limitAmount}
            onChange={(e) => setLimitAmount(e.target.value)}
            placeholder={currency === 'VND' ? '2000000' : '250'}
            className="h-12 w-full rounded-xl border border-hairline bg-subtle/60 px-4 text-right text-xl font-bold tracking-tight text-ink tabular-nums transition-colors focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
          {isEditing && budget && (
            <p className="mt-1.5 text-xs text-ink-muted tabular-nums">
              Đã chi trong kỳ: <strong className="text-ink">{formatCurrency(budget.spent_amount, currency)}</strong>
            </p>
          )}
        </div>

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
          disabled={!isEditing && availableCategories.length === 0}
          className="flex-1 sm:flex-none"
        >
          {submitting ? 'Đang lưu...' : isEditing ? 'Cập nhật hạn mức' : 'Thêm hạn mức'}
        </Button>
      </div>
    </form>
  );
};
