import React from 'react';
import type { Category, Transaction } from '@shared/types';
import { formatDate } from '@/utils/format';
import { Icon } from '@/components/Icon';
import { MoneyAmount } from './MoneyAmount';

interface TransactionItemProps {
  transaction: Transaction;
  category?: Category;
  currency: string;
  showDate?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
  onEdit?: (txn: Transaction) => void;
  onDelete?: (txn: Transaction) => void;
}

export const TransactionItem: React.FC<TransactionItemProps> = ({
  transaction,
  category,
  currency,
  showDate = false,
  selectable = false,
  selected = false,
  onToggleSelect,
  onEdit,
  onDelete,
}) => {
  const cat = transaction.category ?? category;
  const isExpense = transaction.type === 'expense';
  const title = transaction.note?.trim() || cat?.name || 'Giao dịch';

  return (
    <div
      className={`flex items-center justify-between gap-2.5 px-4 py-3.5 transition-colors hover:bg-subtle/50 sm:gap-3 sm:px-5 ${
        selected ? 'bg-brand-soft/45' : ''
      }`}
    >
      {selectable && onToggleSelect && (
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(transaction.id)}
          aria-label={`Chọn giao dịch ${title}`}
          className="h-4 w-4 shrink-0 cursor-pointer rounded accent-brand"
        />
      )}

      <button
        type="button"
        onClick={() => onEdit?.(transaction)}
        disabled={!onEdit}
        className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default"
      >
        <span
          className={`skin-icon-box flex h-10 w-10 shrink-0 items-center justify-center ${
            isExpense ? 'bg-brand-soft text-brand-text' : 'bg-safe/10 text-safe'
          }`}
        >
          <Icon name={cat?.icon ?? 'tag'} size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-medium text-ink">{title}</p>
            {(transaction.has_receipt || transaction.receipt_image) && (
              <span
                title="Có ảnh hóa đơn đính kèm"
                aria-label="Có ảnh hóa đơn đính kèm"
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-brand-soft text-brand-text"
              >
                <Icon name="image" size={10} forceLucide />
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary">
              {cat?.name ?? 'Danh mục'}
            </span>
            {showDate ? (
              <span className="text-[11px] text-ink-muted tabular-nums">
                {formatDate(transaction.transaction_date)}
              </span>
            ) : (
              <span className={`text-[11px] font-medium ${isExpense ? 'text-ink-muted' : 'text-safe'}`}>
                {isExpense ? 'Chi tiêu' : 'Thu nhập'}
              </span>
            )}
          </div>
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <MoneyAmount
          amount={transaction.amount}
          currency={currency}
          sign={isExpense ? '-' : '+'}
          tone={isExpense ? 'expense' : 'income'}
          className="text-right text-sm font-semibold"
        />

        {(onEdit || onDelete) && (
          <div className="flex items-center gap-0.5">
            {onEdit && (
              <button
                type="button"
                aria-label={`Sửa giao dịch ${transaction.note || cat?.name || ''}`}
                onClick={() => onEdit(transaction)}
                className="hidden h-8 w-8 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-brand-soft hover:text-brand-text sm:flex"
              >
                <Icon name="pencil" size={14} />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                aria-label={`Xóa giao dịch ${transaction.note || cat?.name || ''}`}
                onClick={() => onDelete(transaction)}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-exceeded/10 hover:text-exceeded"
              >
                <Icon name="trash-2" size={14} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
