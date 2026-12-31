import React from 'react';
import { BUDGET_COLORS, getThresholdLevel } from '@shared/types';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import { ProgressMascotThumb } from '@/components/theme/ThemeDecorations';
import { formatPercent } from '@/utils/format';
import { Badge } from './Badge';

interface BudgetProgressBarProps {
  percent: number;
  tone?: 'threshold' | 'brand' | 'safe';
  height?: 'sm' | 'md';
  showBadge?: boolean;
  showMascotThumb?: boolean;
  /** Optional 0..100 elapsed period marker rendered as a crisp vertical tick */
  pacePercent?: number;
  paceLabel?: string;
  label?: string;
  className?: string;
}

export const BudgetProgressBar: React.FC<BudgetProgressBarProps> = ({
  percent,
  tone = 'threshold',
  height = 'md',
  showBadge = false,
  showMascotThumb = true,
  pacePercent,
  paceLabel = 'Nhịp ngày hiện tại',
  label = 'Tiến độ ngân sách',
  className = '',
}) => {
  const themeCtx = useOptionalTheme();
  const thumbType =
    showMascotThumb && themeCtx?.decorationsEnabled !== false
      ? (themeCtx?.activePack.skin.progressThumb ?? 'none')
      : 'none';

  const safePercent = Number.isFinite(percent) ? Math.max(0, percent) : 0;
  const clampedWidth = Math.min(100, safePercent);
  const clampedAriaNow = Math.min(100, Math.round(safePercent));
  const hasPaceMarker = pacePercent !== undefined && Number.isFinite(pacePercent);
  const clampedPace = hasPaceMarker ? Math.min(100, Math.max(0, pacePercent)) : 0;
  const level = getThresholdLevel(safePercent);
  const thresholdColor = BUDGET_COLORS[level].hex;

  const fillStyle: React.CSSProperties =
    tone === 'threshold'
      ? { width: `${clampedWidth}%`, backgroundColor: thresholdColor }
      : { width: `${clampedWidth}%` };

  const fillClass =
    tone === 'brand' ? 'bg-brand' : tone === 'safe' ? 'bg-safe' : '';

  const barHeight = height === 'sm' ? 'h-2' : 'h-2.5';
  const badgeTone = tone === 'threshold' ? level : tone;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="relative flex-1">
        <div
          className={`${barHeight} w-full overflow-hidden rounded-full bg-subtle`}
          role="progressbar"
          aria-label={label}
          aria-valuenow={clampedAriaNow}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext={`${Math.round(safePercent)}%`}
        >
          <div
            className={`skin-progress-fill h-full rounded-full transition-[width] duration-300 ${fillClass}`}
            style={fillStyle}
          />
        </div>
        {hasPaceMarker && (
          <span
            data-testid="budget-pace-marker"
            title={`${paceLabel}: ${Math.round(clampedPace)}%`}
            aria-hidden="true"
            style={{ left: `${clampedPace}%` }}
            className="pointer-events-none absolute -top-0.5 -bottom-0.5 w-0.5 -translate-x-1/2 rounded-full bg-ink/75 ring-1 ring-surface dark:bg-white/85"
          />
        )}
        {thumbType !== 'none' && height === 'md' && (
          <ProgressMascotThumb type={thumbType} leftPercent={clampedWidth} />
        )}
      </div>
      {showBadge && (
        <Badge tone={badgeTone} className="min-w-[46px] justify-center">
          {formatPercent(safePercent, 0)}
        </Badge>
      )}
    </div>
  );
};
