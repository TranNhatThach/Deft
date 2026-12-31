import axios from 'axios';
import { SUPPORTED_CURRENCIES, type SupportedCurrency } from '@shared/types';

const CURRENCY_LOCALES: Record<SupportedCurrency, string> = {
  VND: 'vi-VN',
  USD: 'en-US',
  EUR: 'de-DE',
  JPY: 'ja-JP',
  GBP: 'en-GB',
  SGD: 'en-SG',
};

const ZERO_DECIMAL_CURRENCIES = new Set<string>(['VND', 'JPY']);

export function normalizeCurrency(currency?: string | null): SupportedCurrency {
  if (currency && (SUPPORTED_CURRENCIES as readonly string[]).includes(currency)) {
    return currency as SupportedCurrency;
  }
  return 'VND';
}

export function formatNumberOnly(amount: number, currency: string = 'VND'): string {
  const safeCurrency = normalizeCurrency(currency);
  const numeric = Number.isFinite(amount) ? amount : 0;
  const fractionDigits = ZERO_DECIMAL_CURRENCIES.has(safeCurrency) ? 0 : 2;
  return new Intl.NumberFormat(CURRENCY_LOCALES[safeCurrency], {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(numeric);
}

export function formatCurrency(amount: number, currency: string = 'VND'): string {
  const safeCurrency = normalizeCurrency(currency);
  const numeric = Number.isFinite(amount) ? amount : 0;
  const fractionDigits = ZERO_DECIMAL_CURRENCIES.has(safeCurrency) ? 0 : 2;

  if (safeCurrency === 'VND') {
    const formatted = new Intl.NumberFormat('vi-VN', {
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }).format(numeric);
    return `${formatted} đ`;
  }

  return new Intl.NumberFormat(CURRENCY_LOCALES[safeCurrency], {
    style: 'currency',
    currency: safeCurrency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(numeric);
}

export function formatCompactCurrency(amount: number, currency: string = 'VND'): string {
  const safeCurrency = normalizeCurrency(currency);
  const numeric = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(numeric);
  const sign = numeric < 0 ? '-' : '';

  if (safeCurrency === 'VND') {
    if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)}tỷ`;
    if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}tr`;
    if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`;
    return `${sign}${Math.round(abs)}`;
  }

  return new Intl.NumberFormat(CURRENCY_LOCALES[safeCurrency], {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(numeric);
}

export function formatPercent(value: number, decimals: number = 1): string {
  const numeric = Number.isFinite(value) ? value : 0;
  return `${numeric.toFixed(decimals)}%`;
}

export function parseDateOnly(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  return new Date(value);
}

export function formatDate(value: string): string {
  const date = parseDateOnly(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()}`;
}

export function formatShortDate(value: string): string {
  const date = parseDateOnly(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

export function toDateInputValue(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDateGroupLabel(value: string, today: Date = new Date()): string {
  const target = parseDateOnly(value);
  if (Number.isNaN(target.getTime())) return value;

  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const diffDays = Math.round((startOfToday.getTime() - startOfTarget.getTime()) / 86_400_000);

  if (diffDays === 0) return 'Hôm nay';
  if (diffDays === 1) return 'Hôm qua';
  return formatDate(value);
}

export function getPeriodRangeLabel(startDate: string, endDate: string): string {
  return `${formatShortDate(startDate)} – ${formatDate(endDate)}`;
}

/**
 * Escapes a single CSV cell and mitigates spreadsheet formula injection
 * (OWASP: prefix cells starting with =, +, -, @, tab, or CR with a single quote).
 */
export function escapeCsvCell(raw: unknown): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function buildCsvContent(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface PasswordRuleResult {
  id: 'length' | 'upper' | 'digit' | 'special';
  label: string;
  passed: boolean;
}

export function evaluatePasswordRules(password: string): PasswordRuleResult[] {
  return [
    { id: 'length', label: '8–128 ký tự', passed: password.length >= 8 && password.length <= 128 },
    { id: 'upper', label: '1 chữ in hoa (A–Z)', passed: /[A-Z]/.test(password) },
    { id: 'digit', label: '1 chữ số (0–9)', passed: /\d/.test(password) },
    {
      id: 'special',
      label: '1 ký tự đặc biệt (!@#$...)',
      passed: /[^A-Za-z0-9]/.test(password),
    },
  ];
}

export function isPasswordStrong(password: string): boolean {
  return evaluatePasswordRules(password).every((rule) => rule.passed);
}

export function extractApiError(error: unknown, fallback: string = 'Đã xảy ra lỗi. Vui lòng thử lại.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string | string[]; error?: string } | undefined;
    if (Array.isArray(data?.message) && data.message.length > 0) {
      return data.message.join(' ');
    }
    if (typeof data?.message === 'string' && data.message.trim().length > 0) {
      return data.message;
    }
    if (error.response?.status === 429) {
      return 'Quá nhiều yêu cầu. Vui lòng chờ một lúc rồi thử lại.';
    }
    if (error.response?.status === 404) {
      return 'Không tìm thấy dữ liệu hoặc API chưa khả dụng.';
    }
    if (error.response?.status && error.response.status >= 500) {
      return 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.';
    }
    if (error.code === 'ERR_NETWORK') {
      return 'Không thể kết nối máy chủ. Kiểm tra mạng hoặc cấu hình API.';
    }
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}
