import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BudgetPeriodWeeklyAnalyticsResponse } from '@shared/types';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import { getCategorySeriesColor } from '@/utils/analytics';
import { formatCompactCurrency, formatCurrency, formatPercent } from '@/utils/format';
import { Icon } from './Icon';

interface WeeklyStackedChartProps {
  analytics: BudgetPeriodWeeklyAnalyticsResponse;
  currency: string;
}

interface SeriesEntry {
  categoryId: string;
  name: string;
  color: string;
  total: number;
}

export const WeeklyStackedChart: React.FC<WeeklyStackedChartProps> = ({
  analytics,
  currency,
}) => {
  const themeCtx = useOptionalTheme();
  const palette = themeCtx?.activePack.skin.chartColors;
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);

  const { series, chartData } = useMemo(() => {
    const totals = new Map<string, { name: string; total: number }>();
    for (const week of analytics.weeks) {
      for (const slice of week.by_category) {
        const prev = totals.get(slice.category_id);
        totals.set(slice.category_id, {
          name: slice.category_name,
          total: (prev?.total ?? 0) + slice.amount,
        });
      }
    }

    const sorted: SeriesEntry[] = Array.from(totals.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 7)
      .map(([categoryId, info], idx) => ({
        categoryId,
        name: info.name,
        total: info.total,
        color: palette ? palette[idx % palette.length] : getCategorySeriesColor(idx),
      }));

    const trackedIds = new Set(sorted.map((s) => s.categoryId));
    const hasOther = Array.from(totals.keys()).some((id) => !trackedIds.has(id));
    if (hasOther) {
      sorted.push({
        categoryId: '__other__',
        name: 'Danh mục khác',
        total: Array.from(totals.entries())
          .filter(([id]) => !trackedIds.has(id))
          .reduce((sum, [, info]) => sum + info.total, 0),
        color: '#64748B',
      });
    }

    const rows = analytics.weeks.map((week) => {
      const row: Record<string, string | number> = {
        week: week.week,
        label: week.label || `Tuần ${week.week}`,
        day_range: week.day_range,
        total_expense: week.total_expense,
        total_income: week.total_income,
      };
      let otherSum = 0;
      for (const slice of week.by_category) {
        if (trackedIds.has(slice.category_id)) {
          row[slice.category_id] = slice.amount;
        } else {
          otherSum += slice.amount;
        }
      }
      if (hasOther) row['__other__'] = otherSum;
      return row;
    });

    return { series: sorted, chartData: rows };
  }, [analytics, palette]);

  const activeWeekBucket = selectedWeek
    ? analytics.weeks.find((w) => w.week === selectedWeek) ?? null
    : null;

  return (
    <div className="space-y-4">
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
            onClick={(state) => {
              const raw = state?.activePayload?.[0]?.payload?.week;
              if (typeof raw === 'number') {
                setSelectedWeek((prev) => (prev === raw ? null : raw));
              }
            }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--border-hairline)"
              strokeOpacity={0.7}
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 12, fontWeight: 500 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={48}
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              tickFormatter={(val: number) => formatCompactCurrency(val, currency)}
            />
            <Tooltip
              cursor={{ fill: 'var(--brand-soft)', opacity: 0.45 }}
              contentStyle={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                borderRadius: 10,
                fontSize: 12,
                color: 'var(--text-primary)',
                padding: '10px 12px',
                boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                fontVariantNumeric: 'tabular-nums',
              }}
              itemStyle={{ paddingTop: 2, paddingBottom: 2 }}
              formatter={(value: number, name: string) => [
                formatCurrency(value, currency),
                series.find((s) => s.categoryId === name)?.name ?? name,
              ]}
              labelFormatter={(label: string) => {
                const match = chartData.find((d) => d.label === label);
                return match ? `${label} (${match.day_range})` : label;
              }}
            />
            {series.map((item, idx) => (
              <Bar
                key={item.categoryId}
                dataKey={item.categoryId}
                name={item.categoryId}
                stackId="expense"
                fill={item.color}
                radius={idx === series.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                maxBarSize={54}
                className="cursor-pointer transition-opacity hover:opacity-90"
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Category Legend */}
      {series.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-hairline pt-3">
          {series.map((item) => (
            <div key={item.categoryId} className="flex items-center gap-1.5 text-xs text-ink-secondary">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span>{item.name}</span>
              <span className="text-ink-muted tabular-nums">
                {formatCompactCurrency(item.total, currency)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Weekly Summary Pills (clickable drill-down) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {analytics.weeks.map((week) => {
          const isActive = selectedWeek === week.week;
          return (
            <button
              key={week.week}
              type="button"
              aria-pressed={isActive}
              onClick={() => setSelectedWeek((prev) => (prev === week.week ? null : week.week))}
              className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                isActive
                  ? 'border-brand bg-brand-soft/60 ring-1 ring-brand-border'
                  : 'border-hairline bg-subtle/50 hover:border-brand-border/60 hover:bg-subtle'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-xs font-semibold ${isActive ? 'text-brand-text' : 'text-ink'}`}>
                  {week.label || `Tuần ${week.week}`}
                </span>
                <span className="text-[10px] text-ink-muted tabular-nums">{week.day_range}</span>
              </div>
              <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-exceeded tabular-nums">
                <Icon name="arrow-down-right" size={12} />
                {formatCompactCurrency(week.total_expense, currency)}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-safe tabular-nums">
                <Icon name="arrow-up-right" size={11} />
                {formatCompactCurrency(week.total_income, currency)}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Week Drill-down Panel */}
      {activeWeekBucket && (
        <div className="animate-[deftFadeIn_160ms_ease-out] rounded-lg border border-brand-border/70 border-l-[3px] border-l-brand bg-brand-soft/30 p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-semibold text-ink">
              Chi tiết {activeWeekBucket.label || `Tuần ${activeWeekBucket.week}`} ({activeWeekBucket.day_range})
            </p>
            <button
              type="button"
              onClick={() => setSelectedWeek(null)}
              aria-label="Đóng chi tiết tuần"
              className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-surface hover:text-ink"
            >
              <Icon name="x" size={13} />
            </button>
          </div>
          {activeWeekBucket.by_category.length === 0 ? (
            <p className="text-xs text-ink-muted">Không có khoản chi tiêu trong tuần này.</p>
          ) : (
            <div className="space-y-2">
              {activeWeekBucket.by_category.map((slice, idx) => (
                <div key={slice.category_id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-ink">
                      <Icon name={slice.category_icon ?? 'tag'} size={13} className="text-brand-text" />
                      <span>{slice.category_name}</span>
                    </span>
                    <span className="flex items-center gap-3 tabular-nums">
                      <span className="text-ink-muted">{formatPercent(slice.share_percent)}</span>
                      <span className="font-semibold text-ink">
                        {formatCurrency(slice.amount, currency)}
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full transition-[width] duration-200"
                      style={{
                        width: `${Math.min(100, Math.max(2, slice.share_percent))}%`,
                        backgroundColor: getCategorySeriesColor(idx),
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default WeeklyStackedChart;
