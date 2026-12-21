import {
  BUDGET_COLORS,
  getThresholdLevel,
  type AlertThresholdLevel,
  type Notification,
} from '@shared/types';
import { parseDateOnly } from './format';

/**
 * Deterministic Plane-aligned chart series colors for stacked category bars.
 * Avoids neon gradients and keeps crisp contrast in both light and dark modes.
 */
export const CHART_SERIES_COLORS = [
  '#2563EB',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#6366F1',
  '#EC4899',
  '#14B8A6',
  '#F97316',
] as const;

export function getCategorySeriesColor(index: number): string {
  return CHART_SERIES_COLORS[index % CHART_SERIES_COLORS.length];
}

export interface NotificationTierMeta {
  level: AlertThresholdLevel;
  badgeText: string;
  accentHex: string;
  borderClass: string;
  pillClass: string;
}

const TIER_STYLES: Record<AlertThresholdLevel, Omit<NotificationTierMeta, 'level' | 'badgeText' | 'accentHex'>> = {
  safe: {
    borderClass: 'border-l-[#10B981] dark:border-l-[#34D399]',
    pillClass: 'bg-[#ECFDF5] text-[#047857] dark:bg-[#10B981]/15 dark:text-[#6EE7B7]',
  },
  caution: {
    borderClass: 'border-l-[#F59E0B] dark:border-l-[#FBBF24]',
    pillClass: 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#F59E0B]/15 dark:text-[#FCD34D]',
  },
  warning: {
    borderClass: 'border-l-[#F97316] dark:border-l-[#FB923C]',
    pillClass: 'bg-[#FFF7ED] text-[#C2410C] dark:bg-[#F97316]/15 dark:text-[#FDBA74]',
  },
  severe: {
    borderClass: 'border-l-[#EF4444] dark:border-l-[#F87171]',
    pillClass: 'bg-[#FEF2F2] text-[#DC2626] dark:bg-[#EF4444]/15 dark:text-[#FCA5A5]',
  },
  exceeded: {
    borderClass: 'border-l-[#E11D48] dark:border-l-[#FB7185]',
    pillClass: 'bg-[#FFF1F2] text-[#BE123C] dark:bg-[#E11D48]/20 dark:text-[#FDA4AF]',
  },
};

export function getNotificationTier(notification: Notification): NotificationTierMeta {
  const rawThreshold = notification.metadata?.threshold ?? notification.metadata?.percent;
  const numeric = typeof rawThreshold === 'number' && Number.isFinite(rawThreshold) ? rawThreshold : 0;
  const level = getThresholdLevel(numeric);
  const config = BUDGET_COLORS[level];
  const badgeText = numeric > 0 ? `${Math.round(numeric)}%` : notification.type === 'period_reminder' ? 'Nhắc kỳ' : 'Thông báo';

  return {
    level,
    badgeText,
    accentHex: config.hex,
    ...TIER_STYLES[level],
  };
}

export interface PeriodProgressInfo {
  totalDays: number;
  daysPassed: number;
  daysLeft: number;
}

export function getPeriodDaysInfo(startDate: string, endDate: string, now: Date = new Date()): PeriodProgressInfo {
  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { totalDays: 30, daysPassed: 1, daysLeft: 29 };
  }
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const totalDays = Math.max(1, Math.round((e - s) / 86_400_000) + 1);
  const rawPassed = Math.round((t - s) / 86_400_000) + 1;
  const daysPassed = Math.min(totalDays, Math.max(1, rawPassed));
  const daysLeft = Math.max(0, totalDays - daysPassed);
  return { totalDays, daysPassed, daysLeft };
}

export interface SandboxForecast {
  simulatedDailyRate: number;
  projectedTotal: number;
  projectedRemaining: number;
  daysUntilExhausted: number | null;
  level: AlertThresholdLevel;
}

/**
 * Pure local what-if calculator — never mutates database state or timestamps.
 */
export function computeSandboxForecast(
  totalLimit: number,
  totalSpent: number,
  simulatedDay: number,
  totalDays: number,
): SandboxForecast {
  const safeDay = Math.max(1, Math.min(Math.max(1, totalDays), simulatedDay));
  const safeLimit = Math.max(0, totalLimit);
  const safeSpent = Math.max(0, totalSpent);
  const dailyRate = safeSpent / safeDay;
  const projectedTotal = dailyRate * totalDays;
  const projectedRemaining = safeLimit - projectedTotal;
  const remainingNow = safeLimit - safeSpent;

  let daysUntilExhausted: number | null = null;
  if (dailyRate > 0) {
    daysUntilExhausted = remainingNow <= 0 ? 0 : Math.floor(remainingNow / dailyRate);
  }

  const pct = safeLimit > 0 ? (projectedTotal / safeLimit) * 100 : safeSpent > 0 ? 100 : 0;
  return {
    simulatedDailyRate: dailyRate,
    projectedTotal,
    projectedRemaining,
    daysUntilExhausted,
    level: getThresholdLevel(pct),
  };
}
