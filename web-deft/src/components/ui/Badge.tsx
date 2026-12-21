import React from 'react';

export type BadgeTone = 'neutral' | 'brand' | 'safe' | 'caution' | 'warning' | 'severe' | 'exceeded';

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-subtle text-ink-secondary border border-hairline',
  brand: 'bg-brand-soft text-brand-text border border-brand-border/70',
  safe: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25',
  caution: 'bg-amber-50 text-amber-700 border border-amber-200/70 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25',
  warning: 'bg-orange-50 text-orange-700 border border-orange-200/70 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/25',
  severe: 'bg-red-50 text-red-700 border border-red-200/70 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/25',
  exceeded: 'bg-rose-50 text-rose-700 border border-rose-200/70 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/25',
};

export const Badge: React.FC<BadgeProps> = ({
  tone = 'neutral',
  children,
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold tabular-nums ${TONE_CLASSES[tone]} ${className}`}
  >
    {children}
  </span>
);
