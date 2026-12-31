import React from 'react';
import { formatCurrency, formatNumberOnly, normalizeCurrency } from '@/utils/format';

export interface MoneyAmountProps {
  amount: number;
  currency?: string;
  sign?: '+' | '-' | 'auto' | 'none';
  tone?: 'expense' | 'income' | 'neutral' | 'danger';
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<MoneyAmountProps['tone']>, string> = {
  income: 'text-safe',
  danger: 'text-exceeded',
  expense: 'text-ink',
  neutral: 'text-ink',
};

/**
 * Refined fintech currency readout:
 * - Renders VND with same-font `đ` slightly smaller and softer than digits (zero Unicode glyph mismatch).
 * - Keeps ordinary expenses in calm neutral ink, reserves green for income and red strictly for over-budget/negative alerts.
 */
export const MoneyAmount: React.FC<MoneyAmountProps> = ({
  amount,
  currency = 'VND',
  sign = 'none',
  tone = 'neutral',
  className = '',
}) => {
  const safeCurrency = normalizeCurrency(currency);
  const numeric = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(numeric);

  let prefix = '';
  if (sign === '+') {
    prefix = '+';
  } else if (sign === '-') {
    prefix = '-';
  } else if (sign === 'auto') {
    prefix = numeric > 0 ? '+' : numeric < 0 ? '-' : '';
  }

  const toneClass = TONE_CLASSES[tone];

  if (safeCurrency === 'VND') {
    return (
      <span
        className={`inline-flex items-baseline whitespace-nowrap tracking-tight tabular-nums ${toneClass} ${className}`}
      >
        <span>
          {prefix}
          {formatNumberOnly(abs, 'VND')}
        </span>
        <span className="ml-0.5 text-[0.8em] font-medium opacity-65">đ</span>
      </span>
    );
  }

  return (
    <span className={`whitespace-nowrap tracking-tight tabular-nums ${toneClass} ${className}`}>
      {prefix}
      {formatCurrency(abs, safeCurrency)}
    </span>
  );
};
