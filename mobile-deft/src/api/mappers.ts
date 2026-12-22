import {
  Budget,
  BudgetPeriodSummaryResponse,
  CategoryBudgetSummary,
  MAX_FINANCIAL_AMOUNT,
  Notification,
  Transaction,
} from '../../../shared/types';

/** Shape expected by CategoryCard on Dashboard & BudgetScreen */
export interface DashboardCategoryBudget {
  id: string;
  budgetId?: string;
  categoryName: string;
  categoryIcon: string;
  amount: number;
  spent: number;
  percent: number;
  categoryId?: string;
  isExisting?: boolean;
}

/** Shape used by TransactionsScreen list rows */
export interface TransactionListItem {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  amount: number;
  type: 'expense' | 'income';
  note?: string | null;
  date: string;
  transaction_date: string;
}

export type NotificationDisplayType =
  | 'over_budget'
  | 'warning_80'
  | 'warning_70'
  | 'warning_50'
  | 'period_reminder'
  | 'transaction_alert';

/** Shape used by NotificationsScreen */
export interface NotificationListItem {
  id: string;
  type: NotificationDisplayType;
  title: string;
  message: string;
  createdAt: string;
  group: 'today' | 'yesterday' | 'older';
  isRead: boolean;
  categoryId?: string;
  categoryName?: string;
  forecastDaysLeft?: number | null;
  burnRatePerDay?: number;
  remaining?: number;
  periodDaysLeft?: number;
  percent?: number;
}

export interface DashboardSummary {
  periodId: string | null;
  totalLimit: number;
  totalSpent: number;
  totalIncome: number;
  cashRemaining: number;
  totalRemaining: number;
  spentPercent: number;
  burnRatePerDay: number;
  safeToSpendPerDay: number;
  daysLeft: number;
  forecastDaysLeft: number | null;
  categories: DashboardCategoryBudget[];
}

export function isAuthEndpoint(url?: string): boolean {
  if (!url) return false;
  const path = url.split('?')[0].toLowerCase();
  return (
    path.includes('/auth/login') ||
    path.includes('/auth/register') ||
    path.includes('/auth/refresh') ||
    path.includes('/auth/logout') ||
    path.includes('/auth/change-password') ||
    path.includes('/auth/forgot-password') ||
    path.includes('/auth/reset-password')
  );
}

export function extractApiErrorMessage(
  err: unknown,
  fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.',
): string {
  if (!err || typeof err !== 'object') {
    return typeof err === 'string' && err.trim() ? err.trim() : fallback;
  }

  const candidate = err as {
    code?: string;
    message?: unknown;
    response?: {
      status?: number;
      data?: {
        message?: unknown;
        error?: unknown;
      };
    };
  };

  const dataMessage = candidate.response?.data?.message;
  if (Array.isArray(dataMessage)) {
    const joined = dataMessage
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim())
      .join('. ');
    if (joined) return joined;
  } else if (typeof dataMessage === 'string' && dataMessage.trim().length > 0) {
    return dataMessage.trim();
  }

  if (candidate.code === 'ECONNABORTED') {
    return 'Kết nối quá thời gian. Vui lòng thử lại.';
  }
  if (!candidate.response && candidate.message === 'Network Error') {
    return 'Không thể kết nối máy chủ. Kiểm tra mạng và thử lại.';
  }

  const status = candidate.response?.status;
  if (status === 401) return 'Phiên đăng nhập hết hạn hoặc thông tin chưa đúng.';
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
  if (status === 429) return 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.';

  if (typeof candidate.message === 'string' && candidate.message.trim().length > 0) {
    const msg = candidate.message.trim();
    if (!msg.startsWith('Request failed with status code')) {
      return msg;
    }
  }

  return fallback;
}

export interface PasswordChecks {
  minLength: boolean;
  hasUpper: boolean;
  hasDigit: boolean;
  hasSpecial: boolean;
  score: number;
  isStrong: boolean;
}

export function getPasswordChecks(password: string): PasswordChecks {
  const minLength = password.length >= 8 && password.length <= 128;
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const score = [minLength, hasUpper, hasDigit, hasSpecial].filter(Boolean).length;
  return {
    minLength,
    hasUpper,
    hasDigit,
    hasSpecial,
    score,
    isStrong: score === 4,
  };
}

export function formatLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const probe = new Date(year, month - 1, day);
  return (
    probe.getFullYear() === year &&
    probe.getMonth() === month - 1 &&
    probe.getDate() === day
  );
}

export function parseValidIsoDate(input: string): string | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (!isValidCalendarDate(y, m, d)) return null;
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  const vnMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (vnMatch) {
    const d = Number(vnMatch[1]);
    const m = Number(vnMatch[2]);
    const y = Number(vnMatch[3]);
    if (!isValidCalendarDate(y, m, d)) return null;
    return `${vnMatch[3]}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  return null;
}

export function toIsoDate(input: string): string {
  const parsed = parseValidIsoDate(input);
  if (!parsed) {
    throw new Error('Ngày không hợp lệ. Vui lòng nhập theo định dạng DD/MM/YYYY.');
  }
  return parsed;
}

export function todayIsoDate(referenceDate = new Date()): string {
  return formatLocalIsoDate(referenceDate);
}

export function currentMonthPeriodDates(referenceDate = new Date()): {
  start_date: string;
  end_date: string;
} {
  const y = referenceDate.getFullYear();
  const m = referenceDate.getMonth();
  const start = new Date(y, m, 1);
  const end = new Date(y, m + 1, 0);
  return {
    start_date: formatLocalIsoDate(start),
    end_date: formatLocalIsoDate(end),
  };
}

export function parseStrictAmount(
  input: string,
  currency = 'VND',
  options: { allowZero?: boolean } = {},
): number | null {
  const cleaned = (input || '').trim().replace(/\s+/g, '');
  if (!cleaned) return null;
  if (/[^\d.,]/.test(cleaned)) return null;

  const normalizedCurrency = (currency || 'VND').toUpperCase();
  const isZeroDecimal =
    normalizedCurrency === 'VND' ||
    normalizedCurrency === 'VNĐ' ||
    normalizedCurrency === 'JPY';

  let numeric: number;

  if (isZeroDecimal) {
    if (/^\d+$/.test(cleaned)) {
      numeric = Number(cleaned);
    } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
      numeric = Number(cleaned.replace(/\./g, ''));
    } else if (/^\d{1,3}(,\d{3})+$/.test(cleaned)) {
      numeric = Number(cleaned.replace(/,/g, ''));
    } else {
      return null;
    }
  } else {
    if (/^\d+(\.\d{1,2})?$/.test(cleaned)) {
      numeric = Number(cleaned);
    } else if (/^\d+(,\d{1,2})$/.test(cleaned)) {
      numeric = Number(cleaned.replace(',', '.'));
    } else if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(cleaned)) {
      numeric = Number(cleaned.replace(/,/g, ''));
    } else if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(cleaned)) {
      numeric = Number(cleaned.replace(/\./g, '').replace(',', '.'));
    } else {
      return null;
    }
  }

  if (!Number.isFinite(numeric)) return null;
  if (numeric > MAX_FINANCIAL_AMOUNT) return null;
  if (options.allowZero ? numeric < 0 : numeric <= 0) return null;
  return numeric;
}

export function mapBudgetToDashboardCard(b: Budget): DashboardCategoryBudget {
  return {
    id: b.id,
    budgetId: b.id,
    categoryId: b.category_id,
    categoryName: b.category?.name || 'Danh mục',
    categoryIcon: b.category?.icon || 'tag',
    amount: Number(b.limit_amount),
    spent: Number(b.spent_amount),
    percent: Number(b.percent_used ?? 0),
    isExisting: true,
  };
}

export function mapCategorySummaryToDashboardCard(c: CategoryBudgetSummary): DashboardCategoryBudget {
  return {
    id: c.category_id,
    categoryId: c.category_id,
    categoryName: c.category_name || 'Danh mục',
    categoryIcon: c.category_icon || 'tag',
    amount: Number(c.limit_amount),
    spent: Number(c.spent_amount),
    percent: Number(c.percent_used),
  };
}

export function mapBudgetToBudgetRow(b: Budget): DashboardCategoryBudget {
  return mapBudgetToDashboardCard(b);
}

export function mapTransaction(t: Transaction): TransactionListItem {
  const rawDate = t.transaction_date || '';
  const datePart = /^\d{4}-\d{2}-\d{2}/.test(rawDate)
    ? rawDate.slice(0, 10)
    : formatLocalIsoDate(new Date(rawDate));
  const signedAmount = t.type === 'expense' ? -Number(t.amount) : Number(t.amount);
  return {
    id: t.id,
    categoryId: t.category_id,
    categoryName: t.category?.name || 'Danh mục',
    categoryIcon: t.category?.icon || 'tag',
    amount: signedAmount,
    type: t.type,
    note: t.note,
    date: datePart,
    transaction_date: t.transaction_date,
  };
}

export function notificationDisplayType(n: Notification): NotificationDisplayType {
  if (n.type === 'period_reminder') return 'period_reminder';
  const threshold = Number(n.metadata?.threshold ?? 0);
  const percent = Number(n.metadata?.percent ?? 0);
  const peak = Math.max(threshold, percent);
  if (peak >= 100) return 'over_budget';
  if (peak >= 80) return 'warning_80';
  if (peak >= 70) return 'warning_70';
  if (peak >= 50) return 'warning_50';
  return 'transaction_alert';
}

function notificationDateGroup(isoDate: string): NotificationListItem['group'] {
  const d = new Date(isoDate);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  if (d >= startOfToday) return 'today';
  if (d >= startOfYesterday) return 'yesterday';
  return 'older';
}

function formatRelativeTime(isoDate: string): string {
  const d = new Date(isoDate);
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  return d.toLocaleDateString('vi-VN');
}

export function mapNotification(n: Notification): NotificationListItem {
  const meta = n.metadata ?? undefined;
  return {
    id: n.id,
    type: notificationDisplayType(n),
    title: n.title,
    message: n.message,
    createdAt: formatRelativeTime(n.created_at),
    group: notificationDateGroup(n.created_at),
    isRead: n.is_read,
    categoryId: typeof meta?.category_id === 'string' ? meta.category_id : undefined,
    categoryName: typeof meta?.category_name === 'string' ? meta.category_name : undefined,
    forecastDaysLeft:
      typeof meta?.forecast_days_left === 'number' || meta?.forecast_days_left === null
        ? meta.forecast_days_left
        : undefined,
    burnRatePerDay: typeof meta?.burn_rate_per_day === 'number' ? meta.burn_rate_per_day : undefined,
    remaining: typeof meta?.remaining === 'number' ? meta.remaining : undefined,
    periodDaysLeft: typeof meta?.period_days_left === 'number' ? meta.period_days_left : undefined,
    percent: typeof meta?.percent === 'number' ? meta.percent : undefined,
  };
}

export function formatPeriodDateRange(start: string, end: string): string {
  const fmt = (s: string) => {
    const [, m, d] = s.split('T')[0].split('-');
    return `${d}/${m}`;
  };
  return `${fmt(start)} - ${fmt(end)}`;
}

export function mapSummaryResponse(summary: BudgetPeriodSummaryResponse): DashboardSummary {
  const totalLimit = Number(summary.total_limit ?? 0);
  const totalSpent = Number(summary.total_spent ?? 0);
  const totalIncome = Number(summary.total_income ?? 0);
  const remaining = Number(summary.remaining ?? totalLimit - totalSpent);
  const cashRemaining = Number(summary.cash_remaining ?? totalIncome - totalSpent);

  return {
    periodId: summary.budget_period.id,
    totalLimit,
    totalSpent,
    totalIncome,
    cashRemaining,
    totalRemaining: remaining,
    spentPercent: Number(summary.percent_used ?? 0),
    burnRatePerDay: Number(summary.burn_rate_per_day ?? 0),
    safeToSpendPerDay: Number(summary.safe_to_spend_per_day ?? 0),
    daysLeft: Number(summary.days_left ?? 0),
    forecastDaysLeft:
      typeof summary.forecast_days_left === 'number' ? summary.forecast_days_left : null,
    categories: summary.by_category.map(mapCategorySummaryToDashboardCard),
  };
}

export function emptyDashboardSummary(): DashboardSummary {
  return {
    periodId: null,
    totalLimit: 0,
    totalSpent: 0,
    totalIncome: 0,
    cashRemaining: 0,
    totalRemaining: 0,
    spentPercent: 0,
    burnRatePerDay: 0,
    safeToSpendPerDay: 0,
    daysLeft: 0,
    forecastDaysLeft: null,
    categories: [],
  };
}
