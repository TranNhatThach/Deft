/**
 * Deft Shared Types & API Contract Definitions
 * Single source of truth shared between backend-deft (NestJS),
 * web-deft (Plane-grade React + Vite), and mobile-deft (Expo React Native).
 */

// ==========================================
// 1. Core Constants & Policies
// ==========================================

export const SUPPORTED_CURRENCIES = ['VND', 'USD', 'EUR', 'JPY', 'GBP', 'SGD'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const MAX_FINANCIAL_AMOUNT = 999999999999.99;
export const MIN_FINANCIAL_AMOUNT = 0.01;
export const MAX_RECEIPT_DATA_URL_LENGTH = 350000;
export const PRIVACY_POLICY_VERSION = '2026-12-26';
export const TERMS_VERSION = '2026-12-26';

export interface UserUiPreferences {
  theme?: 'light' | 'dark';
  packSelection?: string;
  backdropIntensity?: 'off' | 'subtle' | 'vivid';
  ambientFxEnabled?: boolean;
  decorationsEnabled?: boolean;
  musicTrackId?: string;
  musicVolume?: number;
  crackleEnabled?: boolean;
  reminderEnabled?: boolean;
  reminderTime?: string; // HH:MM
}

// ==========================================
// 2. Core Domain Entities
// ==========================================

export interface User {
  id: string;
  email: string;
  display_name: string;
  currency: string;
  notifications_enabled?: boolean;
  is_admin?: boolean;
  ui_preferences?: UserUiPreferences | null;
  consent_accepted_at?: string | null;
  privacy_policy_version?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RefreshToken {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  revoked_at?: string | null;
  created_at?: string;
}

export type CategoryType = 'expense' | 'income';

export interface Category {
  id: string;
  user_id: string;
  name: string;
  icon?: string | null;
  type: CategoryType;
  created_at: string;
  updated_at: string;
}

export type BudgetPeriodStatus = 'open' | 'closed';

export interface BudgetPeriod {
  id: string;
  user_id: string;
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  status: BudgetPeriodStatus;
  total_limit: number;
  formatted_total_limit?: string;
  created_at: string;
  updated_at?: string;
}

export interface Budget {
  id: string;
  budget_period_id: string;
  category_id: string;
  limit_amount: number;
  spent_amount: number;
  formatted_limit?: string;
  formatted_spent?: string;
  formatted_remaining?: string;
  created_at?: string;
  updated_at?: string;
  // Computed fields for UI
  category?: Category;
  percent_used?: number;
  remaining_amount?: number;
}

export type TransactionType = 'expense' | 'income';

export interface Transaction {
  id: string;
  user_id: string;
  category_id: string;
  budget_period_id?: string | null;
  amount: number;
  formatted_amount?: string;
  currency?: string;
  type: TransactionType;
  note?: string | null;
  receipt_image?: string | null;
  has_receipt?: boolean;
  transaction_date: string; // ISO String or YYYY-MM-DD
  created_at: string;
  updated_at: string;
  // Computed field for UI
  category?: Category;
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly';

export interface RecurringTransaction {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  formatted_amount?: string;
  type: TransactionType;
  note?: string | null;
  frequency: RecurringFrequency;
  next_due_date: string; // YYYY-MM-DD
  is_active: boolean;
  last_applied_at?: string | null;
  created_at: string;
  updated_at: string;
  category?: Category;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  saved_amount: number;
  progress_percent: number;
  remaining_amount: number;
  deadline?: string | null; // YYYY-MM-DD
  formatted_target?: string;
  formatted_saved?: string;
  formatted_remaining?: string;
  created_at: string;
  updated_at: string;
}

export type NotificationType = 'threshold_alert' | 'period_reminder';

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  metadata?: {
    category_id?: string;
    category_name?: string;
    threshold?: number;
    percent?: number;
    budget_period_id?: string;
    total_spent?: number;
    total_limit?: number;
    remaining?: number;
    days_passed?: number;
    burn_rate_per_day?: number;
    forecast_days_left?: number | null;
    period_days_left?: number;
    [key: string]: unknown;
  } | null;
  created_at: string;
}

export interface AlertLog {
  id: string;
  budget_period_id: string;
  category_id?: string | null;
  threshold: number;
  created_at?: string;
}

// ==========================================
// 3. Request & Response DTO Interfaces
// ==========================================

// Auth
export interface RegisterDto {
  email: string;
  password: string;
  display_name: string;
  accepted_terms: boolean;
  turnstile_token?: string;
}

export interface LoginDto {
  email: string;
  password: string;
  turnstile_token?: string;
}

export interface RefreshTokenDto {
  refresh_token: string;
}

export interface ChangePasswordDto {
  current_password: string;
  new_password: string;
}

export interface ForgotPasswordDto {
  email: string;
  turnstile_token?: string;
}

export interface ForgotPasswordResponse {
  message: string;
  /** Returned ONLY in non-production environments when SMTP is unconfigured */
  dev_reset_token?: string;
}

export interface ResetPasswordDto {
  token: string;
  new_password: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  user: User;
}

export interface RefreshResponse {
  access_token: string;
  refresh_token: string;
}

// Users
export interface UpdateUserDto {
  display_name?: string;
  currency?: string;
  notifications_enabled?: boolean;
  ui_preferences?: UserUiPreferences | null;
}

export interface UserDataExportResponse {
  exported_at: string;
  user: User;
  categories: Category[];
  budget_periods: BudgetPeriod[];
  budgets: Budget[];
  transactions: Transaction[];
  recurring_transactions?: RecurringTransaction[];
  savings_goals: SavingsGoal[];
  notifications: Notification[];
  feedbacks?: Feedback[];
}

// Categories
export interface CreateCategoryDto {
  name: string;
  type: CategoryType;
  icon?: string;
}

export interface UpdateCategoryDto {
  name?: string;
  icon?: string;
}

// Budget Periods
export interface CreateBudgetPeriodDto {
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  total_limit: number;
}

export interface UpdateBudgetPeriodDto {
  total_limit?: number;
  start_date?: string;
  end_date?: string;
}

// Budgets
export interface UpsertBudgetDto {
  category_id: string;
  limit_amount: number;
}

export interface CreateBudgetDto {
  budget_period_id: string;
  category_id: string;
  limit_amount: number;
}

export interface UpdateBudgetDto {
  limit_amount: number;
}

export interface CategoryBudgetSummary {
  category_id: string;
  category_name?: string;
  category_icon?: string | null;
  limit_amount: number;
  spent_amount: number;
  percent_used: number;
  share_of_total_percent?: number;
  formatted_limit?: string;
  formatted_spent?: string;
  remaining_amount?: number;
  formatted_remaining?: string;
}

export interface WeeklyCategorySlice {
  category_id: string;
  category_name: string;
  category_icon?: string | null;
  amount: number;
  share_percent: number;
}

export interface WeeklyBucket {
  week: 1 | 2 | 3 | 4;
  label: string;
  day_range: string;
  total_expense: number;
  total_income: number;
  by_category: WeeklyCategorySlice[];
}

export interface BudgetPeriodWeeklyAnalyticsResponse {
  budget_period_id: string;
  currency: string;
  total_expense: number;
  total_income: number;
  average_weekly_expense: number;
  cash_remaining: number;
  burn_rate_per_day: number;
  forecast_days_left: number | null;
  weeks: WeeklyBucket[];
}

export interface BudgetPeriodSummaryResponse {
  budget_period: BudgetPeriod;
  total_limit: number;
  total_spent: number;
  total_income?: number;
  cash_remaining?: number;
  remaining: number;
  percent_used: number;
  burn_rate_per_day?: number;
  safe_to_spend_per_day?: number;
  days_left?: number;
  forecast_days_left?: number | null;
  formatted_total_limit?: string;
  formatted_total_spent?: string;
  formatted_total_income?: string;
  formatted_remaining?: string;
  by_category: CategoryBudgetSummary[];
}

export interface CopyBudgetsDto {
  source_period_id: string;
}

// Savings Goals
export interface CreateSavingsGoalDto {
  name: string;
  target_amount: number;
  deadline?: string | null; // YYYY-MM-DD
}

export interface UpdateSavingsGoalDto {
  name?: string;
  target_amount?: number;
  deadline?: string | null;
}

export interface TopUpSavingsGoalDto {
  amount: number;
  record_transaction?: boolean;
  category_id?: string;
}

export interface WithdrawSavingsGoalDto {
  amount: number;
  record_transaction?: boolean;
  category_id?: string;
}

// Transactions
export type TransactionSortOption = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

export interface CreateTransactionDto {
  category_id: string;
  amount: number;
  type: TransactionType;
  note?: string | null;
  receipt_image?: string | null;
  transaction_date: string; // YYYY-MM-DD or ISO string
}

export interface UpdateTransactionDto {
  category_id?: string;
  amount?: number;
  type?: TransactionType;
  note?: string | null;
  receipt_image?: string | null;
  transaction_date?: string;
}

export interface QueryTransactionsDto {
  category_id?: string;
  type?: TransactionType;
  budget_period_id?: string;
  search?: string;
  from?: string;
  to?: string;
  min_amount?: number;
  max_amount?: number;
  sort?: TransactionSortOption;
  page?: number;
  limit?: number;
}

export interface CreateRecurringTransactionDto {
  category_id: string;
  amount: number;
  type: TransactionType;
  note?: string | null;
  frequency: RecurringFrequency;
  next_due_date: string; // YYYY-MM-DD
}

export interface UpdateRecurringTransactionDto {
  category_id?: string;
  amount?: number;
  type?: TransactionType;
  note?: string | null;
  frequency?: RecurringFrequency;
  next_due_date?: string;
  is_active?: boolean;
}

// Incomes (Dedicated DTOs)
export interface CreateIncomeDto {
  category_id: string;
  amount: number;
  note?: string | null;
  transaction_date: string;
}

export interface UpdateIncomeDto {
  category_id?: string;
  amount?: number;
  note?: string | null;
  transaction_date?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedNotificationsResponse extends PaginatedResponse<Notification> {
  unreadCount: number;
}

// Notifications
export interface QueryNotificationsDto {
  is_read?: boolean;
  page?: number;
  limit?: number;
}

// ==========================================
// 4. API Path Constants
// ==========================================

export const API_PATHS = {
  HEALTH: '/health',
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    CHANGE_PASSWORD: '/auth/change-password',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
  },
  USERS: {
    ME: '/users/me',
    EXPORT: '/users/me/export',
  },
  CATEGORIES: {
    BASE: '/categories',
    BY_ID: (id: string) => `/categories/${id}`,
  },
  BUDGET_PERIODS: {
    BASE: '/budget-periods',
    BY_ID: (id: string) => `/budget-periods/${id}`,
    CURRENT: '/budget-periods/current',
    CLOSE: (id: string) => `/budget-periods/${id}/close`,
    BUDGETS: (id: string) => `/budget-periods/${id}/budgets`,
    COPY_BUDGETS: (id: string) => `/budget-periods/${id}/copy-budgets`,
    SUMMARY: (id: string) => `/budget-periods/${id}/summary`,
    WEEKLY_ANALYTICS: (id: string) => `/budget-periods/${id}/weekly-analytics`,
    WRAPPED: (id: string) => `/budget-periods/${id}/wrapped`,
  },
  BUDGETS: {
    BASE: '/budgets',
    BY_ID: (id: string) => `/budgets/${id}`,
  },
  SAVINGS_GOALS: {
    BASE: '/savings-goals',
    BY_ID: (id: string) => `/savings-goals/${id}`,
    TOP_UP: (id: string) => `/savings-goals/${id}/top-up`,
    WITHDRAW: (id: string) => `/savings-goals/${id}/withdraw`,
  },
  TRANSACTIONS: {
    BASE: '/transactions',
    BY_ID: (id: string) => `/transactions/${id}`,
  },
  RECURRING_TRANSACTIONS: {
    BASE: '/recurring-transactions',
    BY_ID: (id: string) => `/recurring-transactions/${id}`,
    APPLY: (id: string) => `/recurring-transactions/${id}/apply`,
  },
  INCOMES: {
    BASE: '/incomes',
    BY_ID: (id: string) => `/incomes/${id}`,
  },
  NOTIFICATIONS: {
    BASE: '/notifications',
    READ: (id: string) => `/notifications/${id}/read`,
    READ_ALL: '/notifications/read-all',
  },
  FEEDBACK: {
    BASE: '/feedback',
    MINE: '/feedback/mine',
  },
  THEMES: {
    PUBLIC: '/themes',
  },
  ADMIN: {
    OVERVIEW: '/admin/overview',
    USERS: '/admin/users',
    FEEDBACK: '/admin/feedback',
    FEEDBACK_BULK_STATUS: '/admin/feedback/bulk-status',
    FEEDBACK_STATUS: (id: string) => `/admin/feedback/${id}/status`,
    BROADCAST_ANNOUNCEMENT: '/admin/announcements/broadcast',
    THEMES: '/admin/themes',
    THEME_STATUS: (id: string) => `/admin/themes/${id}/status`,
    THEME_BY_ID: (id: string) => `/admin/themes/${id}`,
    ACTIVITY_LOGS: '/admin/activity-logs',
    ACTIVITY_LOGS_PRUNE: '/admin/activity-logs/prune',
  },
} as const;

export type FeedbackCategory = 'bug' | 'ux' | 'feature' | 'other';
export type FeedbackStatus = 'open' | 'triaged' | 'resolved' | 'dismissed';
export type FeedbackPlatform = 'web' | 'mobile' | 'mobile-web';
export type ActivityCategory = 'auth' | 'feature' | 'admin';

export interface AdminActivityLogItem {
  id: string;
  user_id: string | null;
  category: ActivityCategory;
  action: string;
  platform?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  actor: {
    display_name: string;
    masked_email: string;
  } | null;
}

export interface QueryAdminActivityLogsDto {
  category?: ActivityCategory;
  action?: string;
  search?: string;
  days?: number;
  page?: number;
  limit?: number;
}

export interface PruneActivityLogsResponse {
  deleted_count: number;
  retention_days: number;
  cutoff_date: string;
}

export interface Feedback {
  id: string;
  user_id: string;
  category: FeedbackCategory;
  message: string;
  page_path?: string | null;
  app_platform: FeedbackPlatform;
  status: FeedbackStatus;
  created_at: string;
  updated_at: string;
}

export interface CreateFeedbackDto {
  category: FeedbackCategory;
  message: string;
  page_path?: string | null;
  app_platform?: FeedbackPlatform;
}

export interface CreateFeedbackResponse {
  feedback: Feedback;
  notified: boolean;
}

// Admin Operations (Privacy-minimized — zero raw financial amounts/notes/receipts)
export interface AdminSignupDayPoint {
  date: string; // YYYY-MM-DD
  count: number;
}

export interface AdminActivityDayPoint {
  date: string; // YYYY-MM-DD
  signups: number;
  transactions: number;
}

export interface AdminOverviewResponse {
  totals: {
    users: number;
    new_users_7d: number;
    active_users_7d: number;
    transactions: number;
    budget_periods: number;
    savings_goals: number;
    recurring_transactions: number;
    feedback_total: number;
    feedback_open: number;
    feedback_open_bugs: number;
    feedback_triaged: number;
    feedback_resolved: number;
    feedback_dismissed: number;
  };
  adoption: {
    users_with_period: number;
    users_with_transaction: number;
    users_with_goal: number;
    users_with_recurring: number;
    users_with_notifications: number;
  };
  feedback_by_category: {
    bug: number;
    ux: number;
    feature: number;
    other: number;
  };
  theme_distribution: Array<{
    pack_id: string;
    count: number;
  }>;
  mode_distribution: {
    light: number;
    dark: number;
    unset: number;
  };
  runtime: {
    environment: string;
    db_latency_ms: number;
    mail_configured: boolean;
    feedback_notify_configured: boolean;
    turnstile_configured: boolean;
    admin_count: number;
  };
  signups_last_7_days: AdminSignupDayPoint[];
  activity_last_14_days: AdminActivityDayPoint[];
}

export interface AdminUserSummary {
  id: string;
  display_name: string;
  masked_email: string;
  currency: string;
  notifications_enabled: boolean;
  last_active_at: string | null;
  created_at: string;
  counts: {
    transactions: number;
    budget_periods: number;
    savings_goals: number;
    recurring_transactions: number;
    feedbacks: number;
  };
}

export interface AdminFeedbackItem extends Feedback {
  reporter: {
    display_name: string;
    masked_email: string;
  } | null;
}

export interface QueryAdminUsersDto {
  search?: string;
  activity?: 'all' | 'active_7d' | 'inactive';
  sort?: 'newest' | 'most_transactions';
  page?: number;
  limit?: number;
}

export interface QueryAdminFeedbackDto {
  search?: string;
  status?: FeedbackStatus;
  category?: FeedbackCategory;
  page?: number;
  limit?: number;
}

export interface UpdateFeedbackStatusDto {
  status: FeedbackStatus;
}

export interface BulkUpdateFeedbackStatusDto {
  ids: string[];
  status: FeedbackStatus;
}

export interface BulkUpdateFeedbackStatusResponse {
  updated_count: number;
  status: FeedbackStatus;
}

export type AdminBroadcastAudience = 'all' | 'active_7d' | 'notifications_on';

export interface BroadcastAnnouncementDto {
  title: string;
  message: string;
  audience: AdminBroadcastAudience;
}

export interface BroadcastAnnouncementResponse {
  sent_count: number;
  audience: AdminBroadcastAudience;
}

export type PublishedThemeStatus = 'draft' | 'published';

export interface PublishedThemeRecord {
  id: string;
  name: string;
  status: PublishedThemeStatus;
  manifest: Record<string, unknown>;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpsertPublishedThemeDto {
  id: string;
  name: string;
  status?: PublishedThemeStatus;
  manifest: Record<string, unknown>;
}

export interface UpdatePublishedThemeStatusDto {
  status: PublishedThemeStatus;
}

// ==========================================
// DEFT Wrapped (Story Recap & Encouraging AI Copy)
// ==========================================

export type WrappedPosterVariant =
  | 'festival-pass'
  | 'collage-zine'
  | 'blind-box'
  | 'cobalt-pulse';

export type WrappedCopyTone = 'encouraging' | 'playful' | 'gentle';
export type WrappedRank = 'S' | 'A' | 'B' | 'C';

export interface WrappedTopCategory {
  category_id: string;
  name: string;
  icon: string | null;
  amount: number;
  share_percent: number;
}

export interface WrappedCopy {
  persona_title: string;
  persona_tagline: string;
  comfort_note: string;
  fun_insight: string;
  next_challenge: string;
  tone: WrappedCopyTone;
  source: 'ai' | 'rule';
}

export interface BudgetPeriodWrappedResponse {
  period: {
    id: string;
    start_date: string;
    end_date: string;
    status: BudgetPeriodStatus;
    total_limit: number;
  };
  currency: string;
  metrics: {
    total_spent: number;
    total_income: number;
    net_saved: number;
    percent_used: number;
    kept_budget_percent: number;
    transaction_count: number;
    streak_days: number;
    no_spend_days: number;
    weekend_vs_weekday_ratio: number;
    peak_spend_day: { date: string; amount: number } | null;
  };
  top_categories: WrappedTopCategory[];
  top_goal: {
    name: string;
    saved_amount: number;
    target_amount: number;
    progress_percent: number;
  } | null;
  rank: WrappedRank;
  copy: WrappedCopy;
  recommended_variant: WrappedPosterVariant;
}

// ==========================================
// 5. Threshold & Design Constants
// ==========================================

export const BUDGET_THRESHOLDS = [50, 70, 80, 100] as const;

export type AlertThresholdLevel = 'safe' | 'caution' | 'warning' | 'severe' | 'exceeded';

export interface ThresholdColorConfig {
  label: string;
  hex: string;
  badgeBg: string;
  badgeText: string;
  level: AlertThresholdLevel;
}

export const BUDGET_COLORS: Record<AlertThresholdLevel, ThresholdColorConfig> = {
  safe: {
    label: 'An toàn (<50%)',
    hex: '#10B981',
    badgeBg: '#ECFDF5',
    badgeText: '#047857',
    level: 'safe',
  },
  caution: {
    label: 'Chú ý (50-69%)',
    hex: '#F59E0B',
    badgeBg: '#FFFBEB',
    badgeText: '#B45309',
    level: 'caution',
  },
  warning: {
    label: 'Cảnh báo (70-79%)',
    hex: '#F97316',
    badgeBg: '#FFF7ED',
    badgeText: '#C2410C',
    level: 'warning',
  },
  severe: {
    label: 'Nghiêm trọng (80-99%)',
    hex: '#EF4444',
    badgeBg: '#FEF2F2',
    badgeText: '#DC2626',
    level: 'severe',
  },
  exceeded: {
    label: 'Vượt ngân sách (≥100%)',
    hex: '#E11D48',
    badgeBg: '#FFF1F2',
    badgeText: '#BE123C',
    level: 'exceeded',
  },
};

export const getThresholdLevel = (percent: number): AlertThresholdLevel => {
  if (percent >= 100) return 'exceeded';
  if (percent >= 80) return 'severe';
  if (percent >= 70) return 'warning';
  if (percent >= 50) return 'caution';
  return 'safe';
};

export const THEME = {
  colors: {
    primary: '#2563EB',
    primaryDark: '#1D4ED8',
    primaryBrightDark: '#60A5FA',
    primaryForeground: '#FFFFFF',
    primaryForegroundDark: '#0F1D3A',
    background: '#F4F7FB',
    canvasLight: '#F4F7FB',
    sidebarLight: '#EDF2F9',
    cardBackground: '#FFFFFF',
    textMain: '#0F1D3A',
    textMuted: '#6B7D99',
    border: '#DDE5F0',
    income: '#10B981',
    expense: '#E11D48',
    // DEFT Midnight Navy-Obsidian dark surface hierarchy
    canvasDark: '#090D16',
    sidebarDark: '#0E1422',
    cardDark: '#131B2C',
    subtleDark: '#1B253A',
    borderDark: '#24314A',
    textDark: '#F8FAFC',
    textSecondaryDark: '#94A6C2',
    textMutedDark: '#647899',
  },
  borderRadius: {
    card: 16,
    button: 12,
    input: 10,
    badge: 8,
  },
  typography: {
    heading: 20,
    subheading: 16,
    body: 14,
    caption: 11,
  },
} as const;
