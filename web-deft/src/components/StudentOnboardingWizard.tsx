import React, { useMemo, useState } from 'react';
import type { Category } from '@shared/types';
import { budgetPeriodsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { extractApiError, formatCurrency, toDateInputValue } from '@/utils/format';
import { Icon } from './Icon';
import { Badge, Button, Card } from './ui';

interface StudentOnboardingWizardProps {
  categories: Category[];
  onCompleted: (periodId: string) => Promise<void>;
  onOpenCustomModal: () => void;
}

const PRESETS = [
  {
    id: 'saver',
    label: 'Tiết kiệm',
    amountVnd: 3_000_000,
    amountUsd: 150,
    description: 'Ưu tiên ăn nấu, ký túc xá & chi tiêu thiết yếu',
    icon: 'shield-check',
  },
  {
    id: 'balanced',
    label: 'Tiêu chuẩn',
    amountVnd: 5_000_000,
    amountUsd: 250,
    description: 'Cân bằng học tập, ăn uống, đi lại & giải trí nhẹ',
    icon: 'sparkles',
  },
  {
    id: 'comfort',
    label: 'Thoải mái',
    amountVnd: 8_000_000,
    amountUsd: 400,
    description: 'Dư dả cho phòng trọ, hoạt động CLB & dự phòng',
    icon: 'wallet',
  },
] as const;

export const StudentOnboardingWizard: React.FC<StudentOnboardingWizardProps> = ({
  categories,
  onCompleted,
  onOpenCustomModal,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency ?? 'VND';
  const isVnd = currency === 'VND';

  const [selectedId, setSelectedId] = useState<string>('balanced');
  const [customAmount, setCustomAmount] = useState<string>('');
  const [autoAllocate, setAutoAllocate] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const expenseCategories = useMemo(
    () => (categories ?? []).filter((c) => c.type === 'expense'),
    [categories],
  );

  const effectiveTotal = useMemo(() => {
    const custom = Number(customAmount.replace(/,/g, '').trim());
    if (customAmount.trim() && Number.isFinite(custom) && custom > 0) return custom;
    const preset = PRESETS.find((p) => p.id === selectedId) ?? PRESETS[1];
    return isVnd ? preset.amountVnd : preset.amountUsd;
  }, [customAmount, selectedId, isVnd]);

  const handleStart = async () => {
    if (!Number.isFinite(effectiveTotal) || effectiveTotal <= 0) {
      showToast({ variant: 'warning', title: 'Vui lòng nhập hạn mức hợp lệ' });
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      const created = await budgetPeriodsApi.create({
        start_date: toDateInputValue(start),
        end_date: toDateInputValue(end),
        total_limit: effectiveTotal,
      });

      if (autoAllocate && expenseCategories.length > 0) {
        const count = Math.min(expenseCategories.length, 6);
        const rawShare = effectiveTotal / count;
        const step = isVnd ? 10_000 : 1;
        const roundedShare = Math.max(step, Math.floor(rawShare / step) * step);
        const targets = expenseCategories.slice(0, count);
        for (const cat of targets) {
          await budgetPeriodsApi.upsertBudget(created.id, {
            category_id: cat.id,
            limit_amount: roundedShare,
          });
        }
      }

      showToast({
        variant: 'success',
        title: 'Đã khởi tạo kỳ ngân sách tháng này!',
        description: autoAllocate
          ? `Đã chia đều mẫu cho ${Math.min(expenseCategories.length, 6)} danh mục chi tiêu.`
          : undefined,
      });
      await onCompleted(created.id);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể khởi tạo nhanh',
        description: extractApiError(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card padding="lg" className="mx-auto max-w-2xl space-y-5">
      <div className="space-y-1.5 text-center">
        <Badge tone="brand">Thiết lập trong 30 giây</Badge>
        <h2 className="text-xl font-bold tracking-tight text-ink">
          Chọn ngân sách tháng đầu tiên của bạn
        </h2>
        <p className="mx-auto max-w-md text-xs leading-relaxed text-ink-secondary">
          Chọn nhanh một mức chi tiêu phù hợp với sinh viên hoặc nhập số riêng. Bạn luôn có thể chỉnh sửa lại hạn mức từng danh mục sau đó.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {PRESETS.map((preset) => {
          const val = isVnd ? preset.amountVnd : preset.amountUsd;
          const active = !customAmount.trim() && selectedId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setSelectedId(preset.id);
                setCustomAmount('');
              }}
              className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                active
                  ? 'border-brand bg-brand-soft/75 ring-1 ring-brand-border'
                  : 'border-hairline bg-subtle/40 hover:border-brand-border/60 hover:bg-subtle'
              }`}
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  active ? 'bg-brand text-white' : 'bg-surface text-brand-text'
                }`}
              >
                <Icon name={preset.icon} size={17} />
              </span>
              <span className="mt-3 text-sm font-bold text-ink">{preset.label}</span>
              <span className="mt-0.5 text-base font-bold text-brand-text tabular-nums">
                {formatCurrency(val, currency)}
              </span>
              <span className="mt-1.5 text-[11px] leading-snug text-ink-muted">
                {preset.description}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
        <div>
          <label
            htmlFor="onboarding-custom-limit"
            className="mb-1.5 block text-xs font-semibold text-ink-secondary"
          >
            Hoặc nhập hạn mức riêng ({currency})
          </label>
          <input
            id="onboarding-custom-limit"
            type="number"
            inputMode="decimal"
            min={1}
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            placeholder={isVnd ? 'Ví dụ: 4500000' : 'Ví dụ: 300'}
            className="h-10 w-full rounded-xl border border-hairline bg-subtle/60 px-3.5 text-sm font-semibold text-ink tabular-nums focus:border-brand focus:bg-surface focus:outline-none"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-hairline bg-subtle/40 px-3.5 py-2.5 text-xs text-ink-secondary">
          <input
            type="checkbox"
            checked={autoAllocate}
            onChange={(e) => setAutoAllocate(e.target.checked)}
            className="h-4 w-4 rounded accent-brand"
          />
          <span>
            Tự động phân bổ đều cho{' '}
            <strong className="text-ink">{Math.min(expenseCategories.length, 6)}</strong> danh mục chi
          </span>
        </label>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <Button variant="ghost" size="md" onClick={onOpenCustomModal}>
          Tùy chỉnh ngày kỳ thủ công
        </Button>
        <Button
          variant="primary"
          size="md"
          leftIcon="sparkles"
          loading={submitting}
          onClick={() => void handleStart()}
        >
          Bắt đầu với {formatCurrency(effectiveTotal, currency)}
        </Button>
      </div>
    </Card>
  );
};
