import React, { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { CategoryBudgetSummary } from '@shared/types';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import { getCategorySeriesColor } from '@/utils/analytics';
import { formatCompactCurrency, formatCurrency, formatPercent } from '@/utils/format';

interface CategoryDonutChartProps {
  categories: CategoryBudgetSummary[];
  totalSpent: number;
  currency: string;
  onSelectCategory?: (categoryId: string) => void;
}

interface DonutSlice {
  id: string;
  name: string;
  value: number;
  share: number;
  color: string;
  clickable: boolean;
}

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({
  categories,
  totalSpent,
  currency,
  onSelectCategory,
}) => {
  const themeCtx = useOptionalTheme();
  const palette = themeCtx?.activePack.skin.chartColors;

  const { slices, topSlice, sumValue } = useMemo(() => {
    const positive = categories
      .filter((c) => Number(c.spent_amount) > 0)
      .sort((a, b) => Number(b.spent_amount) - Number(a.spent_amount));

    const effectiveTotal =
      totalSpent > 0
        ? totalSpent
        : positive.reduce((acc, c) => acc + Number(c.spent_amount), 0);

    const head = positive.slice(0, 6);
    const tail = positive.slice(6);

    const mapped: DonutSlice[] = head.map((cat, idx) => ({
      id: cat.category_id,
      name: cat.category_name ?? 'Danh mục',
      value: Number(cat.spent_amount),
      share: effectiveTotal > 0 ? (Number(cat.spent_amount) / effectiveTotal) * 100 : 0,
      color: palette ? palette[idx % palette.length] : getCategorySeriesColor(idx),
      clickable: true,
    }));

    if (tail.length > 0) {
      const otherVal = tail.reduce((acc, c) => acc + Number(c.spent_amount), 0);
      mapped.push({
        id: '__other__',
        name: 'Danh mục khác',
        value: otherVal,
        share: effectiveTotal > 0 ? (otherVal / effectiveTotal) * 100 : 0,
        color: '#647899',
        clickable: false,
      });
    }

    return { slices: mapped, topSlice: mapped[0] ?? null, sumValue: effectiveTotal };
  }, [categories, totalSpent, palette]);

  if (slices.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-ink-muted">
        Chưa có chi tiêu theo danh mục trong kỳ này.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative mx-auto h-[188px] w-full max-w-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="64%"
              outerRadius="88%"
              paddingAngle={2}
              cornerRadius={5}
              stroke="none"
            >
              {slices.map((entry) => (
                <Cell
                  key={entry.id}
                  fill={entry.color}
                  className={entry.clickable && onSelectCategory ? 'cursor-pointer' : ''}
                  onClick={() => {
                    if (entry.clickable && onSelectCategory) onSelectCategory(entry.id);
                  }}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                borderRadius: 10,
                fontSize: 12,
                color: 'var(--text-primary)',
                padding: '8px 10px',
                boxShadow: '0 8px 24px rgba(15, 29, 58, 0.14)',
                fontVariantNumeric: 'tabular-nums',
              }}
              formatter={(value: number, name: string) => [
                formatCurrency(value, currency),
                name,
              ]}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Center Metric */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            {topSlice ? 'Cao nhất' : 'Tổng chi'}
          </span>
          <span className="mt-0.5 text-xl font-bold tracking-tight text-ink tabular-nums">
            {topSlice ? formatPercent(topSlice.share, 0) : '0%'}
          </span>
          <span className="max-w-[96px] truncate text-[10px] font-medium text-ink-secondary tabular-nums">
            {formatCompactCurrency(sumValue, currency)}
          </span>
        </div>
      </div>

      {/* Ranked Legend */}
      <div className="space-y-1.5 border-t border-hairline pt-3">
        {slices.map((slice) => {
          const inner = (
            <>
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                  aria-hidden="true"
                />
                <span className="truncate text-xs font-medium text-ink">{slice.name}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2.5 text-xs tabular-nums">
                <span className="text-ink-muted">{formatPercent(slice.share, 0)}</span>
                <span className="font-semibold text-ink">
                  {formatCompactCurrency(slice.value, currency)}
                </span>
              </span>
            </>
          );

          if (slice.clickable && onSelectCategory) {
            return (
              <button
                key={slice.id}
                type="button"
                onClick={() => onSelectCategory(slice.id)}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-subtle"
              >
                {inner}
              </button>
            );
          }

          return (
            <div key={slice.id} className="flex items-center justify-between gap-2 px-2 py-1.5">
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CategoryDonutChart;
