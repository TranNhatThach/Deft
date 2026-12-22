import React from 'react';
import { Link } from 'react-router-dom';
import type { RecurringTransaction } from '@shared/types';
import { Icon } from '@/components/Icon';
import { Badge, Button } from '@/components/ui';
import { formatCurrency, formatDate, toDateInputValue } from '@/utils/format';

const ISO_DATE_PREFIX = /^(\d{4}-\d{2}-\d{2})/;

/**
 * Pure selector returning active recurring items whose due date is on or before `todayIso`,
 * ordered earliest due date first. Uses local YYYY-MM-DD comparison to avoid UTC timezone drift.
 */
export function getDueRecurringItems(
  items: RecurringTransaction[],
  todayIso: string = toDateInputValue(),
): RecurringTransaction[] {
  return items
    .filter((item) => {
      if (!item.is_active || typeof item.next_due_date !== 'string') return false;
      const match = ISO_DATE_PREFIX.exec(item.next_due_date.trim());
      if (!match) return false;
      return match[1] <= todayIso;
    })
    .sort((a, b) => a.next_due_date.localeCompare(b.next_due_date));
}

interface DueRecurringBannerProps {
  items: RecurringTransaction[];
  currency: string;
  applyingId: string | null;
  onApply: (item: RecurringTransaction) => void;
}

export const DueRecurringBanner: React.FC<DueRecurringBannerProps> = ({
  items,
  currency,
  applyingId,
  onApply,
}) => {
  if (items.length === 0) return null;

  const primary = items[0];
  const isApplying = applyingId === primary.id;
  const label = primary.note?.trim() || primary.category?.name || 'Giao dịch định kỳ';
  const amountPrefix = primary.type === 'income' ? '+' : '-';

  return (
    <section
      aria-label="Hóa đơn định kỳ đến hạn"
      className="flex flex-col gap-3 rounded-2xl border border-warning/35 bg-warning/8 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning">
          <Icon name="clock" size={17} forceLucide />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-semibold text-ink">
              {items.length === 1
                ? '1 giao dịch định kỳ đến hạn'
                : `${items.length} giao dịch định kỳ đến hạn`}
            </h3>
            <Badge tone="warning">Hạn {formatDate(primary.next_due_date)}</Badge>
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-muted tabular-nums">
            <span className="font-medium text-ink">{label}</span> ·{' '}
            <span className={primary.type === 'income' ? 'font-semibold text-safe' : 'font-semibold text-ink'}>
              {amountPrefix}
              {formatCurrency(Number(primary.amount), currency)}
            </span>
            {items.length > 1 ? ` · và ${items.length - 1} khoản khác` : ''}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          leftIcon="check"
          loading={isApplying}
          disabled={applyingId !== null}
          onClick={() => onApply(primary)}
        >
          Ghi ngay
        </Button>
        <Link
          to="/budgets?tab=recurring"
          className="inline-flex h-8 items-center gap-1 rounded-xl border border-hairline bg-surface px-3 text-xs font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
        >
          Xem tất cả
          <Icon name="arrow-right" size={13} forceLucide />
        </Link>
      </div>
    </section>
  );
};
