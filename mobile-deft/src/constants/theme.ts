/**
 * Deft Finance — Plane-Grade Design Tokens & Helpers
 * Single source of truth for Light/Dark colors, radii, spacing, and formatters.
 * Aligned with shared/types.ts THEME & BUDGET_COLORS and plane-design-tokens.md.
 */
import type { TextStyle, ViewStyle } from 'react-native';

export interface ThemeColors {
  primary: string;
  primaryPressed: string;
  primaryText: string;
  primarySoftBg: string;
  primaryBorder: string;
  background: string;
  card: string;
  subtle: string;
  text: string;
  textSecondary: string;
  muted: string;
  border: string;

  // Budget spectrum
  safe: string;
  attention: string;
  warning: string;
  critical: string;
  overBudget: string;

  // Surface helpers
  inputBg: string;
  secondaryBg: string;
  expenseBg: string;
  expenseText: string;
  expenseBorder: string;
  incomeBg: string;
  incomeText: string;
  warningBg: string;
  overlay: string;
  badgeNeutralBg: string;
  badgeNeutralText: string;
  unreadCardBg: string;
  headerTitle: string;
}

export const LIGHT_COLORS: ThemeColors = {
  primary: '#2563EB',
  primaryPressed: '#1D4ED8',
  primaryText: '#1D4ED8',
  primarySoftBg: '#EFF6FF',
  primaryBorder: '#BFDBFE',
  background: '#F4F7FB',
  card: '#FFFFFF',
  subtle: '#F1F5FA',
  text: '#0F1D3A',
  textSecondary: '#475874',
  muted: '#6B7D99',
  border: '#DDE5F0',

  // Semantic fintech budget spectrum
  safe: '#10B981',
  attention: '#F59E0B',
  warning: '#F97316',
  critical: '#EF4444',
  overBudget: '#E11D48',

  // Surface helpers
  inputBg: '#FFFFFF',
  secondaryBg: '#F1F5FA',
  expenseBg: '#FFF1F2',
  expenseText: '#BE123C',
  expenseBorder: '#FECDD3',
  incomeBg: '#ECFDF5',
  incomeText: '#047857',
  warningBg: '#FFFBEB',
  overlay: 'rgba(9, 13, 22, 0.56)',
  badgeNeutralBg: '#F1F5FA',
  badgeNeutralText: '#475874',
  unreadCardBg: '#EFF6FF',
  headerTitle: '#0F1D3A',
};

export const DARK_COLORS: ThemeColors = {
  primary: '#3B82F6',
  primaryPressed: '#60A5FA',
  primaryText: '#93C5FD',
  primarySoftBg: 'rgba(59, 130, 246, 0.16)',
  primaryBorder: 'rgba(96, 165, 250, 0.32)',
  background: '#090D16',
  card: '#131B2C',
  subtle: '#1B253A',
  text: '#F8FAFC',
  textSecondary: '#94A6C2',
  muted: '#647899',
  border: '#24314A',

  // Semantic fintech budget spectrum
  safe: '#34D399',
  attention: '#FBBF24',
  warning: '#FB923C',
  critical: '#F87171',
  overBudget: '#FB7185',

  // Surface helpers
  inputBg: '#0E1422',
  secondaryBg: '#1B253A',
  expenseBg: 'rgba(225, 29, 72, 0.16)',
  expenseText: '#FDA4AF',
  expenseBorder: 'rgba(251, 113, 133, 0.42)',
  incomeBg: 'rgba(16, 185, 129, 0.16)',
  incomeText: '#6EE7B7',
  warningBg: 'rgba(245, 158, 11, 0.16)',
  overlay: 'rgba(5, 8, 15, 0.74)',
  badgeNeutralBg: '#1B253A',
  badgeNeutralText: '#94A6C2',
  unreadCardBg: 'rgba(59, 130, 246, 0.14)',
  headerTitle: '#F8FAFC',
};

/** Default light palette export retained for backwards compatibility */
export const COLORS = LIGHT_COLORS;

// ─── Elevation / Shadows ─────────────────────────────────
export const SHADOWS: Record<'card' | 'elevated' | 'primaryButton', ViewStyle> = {
  card: {
    shadowColor: '#0F1D3A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#0F1D3A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.10,
    shadowRadius: 24,
    elevation: 6,
  },
  primaryButton: {
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.30,
    shadowRadius: 12,
    elevation: 5,
  },
};

// ─── Radii ───────────────────────────────────────────────
export const RADII = {
  card: 16,
  button: 12,
  input: 12,
  badge: 8,
  pill: 9999,
} as const;

// ─── Spacing ─────────────────────────────────────────────
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

// ─── Typography helper ───────────────────────────────────
export const TABULAR_NUMS: TextStyle = {
  fontVariant: ['tabular-nums'],
};

// ─── Budget color by percentage ──────────────────────────
export function getBudgetColor(percent: number): string {
  const safePercent = Number.isFinite(percent) ? percent : 0;
  if (safePercent >= 100) return LIGHT_COLORS.overBudget;
  if (safePercent >= 80) return LIGHT_COLORS.critical;
  if (safePercent >= 70) return LIGHT_COLORS.warning;
  if (safePercent >= 50) return LIGHT_COLORS.attention;
  return LIGHT_COLORS.safe;
}

// ─── Formatters ──────────────────────────────────────────
export function formatCurrency(amount: number, currency = 'VND'): string {
  const normalizedCurrency = (currency || 'VND').toUpperCase();
  const isVnd = normalizedCurrency === 'VND' || normalizedCurrency === 'VNĐ';
  const isZeroDecimal = isVnd || normalizedCurrency === 'JPY';
  const unit = isVnd ? 'đ' : normalizedCurrency;

  if (!Number.isFinite(amount)) {
    return isZeroDecimal ? `0 ${unit}` : `0.00 ${unit}`;
  }

  const isNegative = amount < 0;
  const abs = Math.abs(amount);
  const formatted = isVnd
    ? Math.round(abs).toLocaleString('vi-VN')
    : isZeroDecimal
      ? Math.round(abs).toLocaleString('en-US')
      : abs.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });

  if (isNegative && abs > 0) return `-${formatted} ${unit}`;
  return `${formatted} ${unit}`;
}

export function formatNumberOnly(amount: number, currency = 'VND'): string {
  if (!Number.isFinite(amount)) return '0';
  const normalizedCurrency = (currency || 'VND').toUpperCase();
  if (normalizedCurrency === 'VND' || normalizedCurrency === 'VNĐ') {
    return Math.round(amount).toLocaleString('vi-VN');
  }
  if (normalizedCurrency === 'JPY') {
    return Math.round(amount).toLocaleString('en-US');
  }
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function getCurrencyUnitLabel(currency = 'VND'): string {
  const normalized = (currency || 'VND').toUpperCase();
  return normalized === 'VNĐ' ? 'VND' : normalized;
}

export function getCurrencyDisplayName(currency = 'VND'): string {
  const labels: Record<string, string> = {
    VND: 'Việt Nam Đồng (VND)',
    USD: 'Đô la Mỹ (USD)',
    EUR: 'Euro (EUR)',
    JPY: 'Yên Nhật (JPY)',
    GBP: 'Bảng Anh (GBP)',
    SGD: 'Đô la Singapore (SGD)',
  };
  const key = (currency || 'VND').toUpperCase();
  return labels[key] || key;
}
