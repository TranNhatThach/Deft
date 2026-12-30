/**
 * Mirrored runtime constants from `shared/types.ts` (canonical contract).
 * Kept inside `backend-deft/src` so `tsc` / `nest build` preserves `dist/main.js` output layout.
 * Keep strictly synchronized with `shared/types.ts`.
 */

export const SUPPORTED_CURRENCIES = ['VND', 'USD', 'EUR', 'JPY', 'GBP', 'SGD'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const MAX_FINANCIAL_AMOUNT = 999999999999.99;
export const MIN_FINANCIAL_AMOUNT = 0.01;
export const MAX_RECEIPT_DATA_URL_LENGTH = 350000;
export const RECEIPT_DATA_URL_REGEX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
export const PRIVACY_POLICY_VERSION = '2026-12-26';
export const TERMS_VERSION = '2026-12-26';
export const BUDGET_THRESHOLDS = [50, 70, 80, 100] as const;

export const STRONG_PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;

export const DEFAULT_DEV_CORS_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:8081',
] as const;
