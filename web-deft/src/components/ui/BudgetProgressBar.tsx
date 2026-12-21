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
  label?: string;
  className?: string;
}

export const BudgetProgressBar: React.FC<BudgetProgressBarProps> = ({
  percent,
  tone = 'threshold',
  height = 'md',
  showBadge = false,
  showMascotThumb = true,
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
