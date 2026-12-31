import {
  API_PATHS,
  type AdminActivityLogItem,
  type AdminFeedbackItem,
  type AdminOverviewResponse,
  type AdminUserSummary,
  type AuthResponse,
  type BroadcastAnnouncementDto,
  type BroadcastAnnouncementResponse,
  type Budget,
  type BudgetPeriod,
  type BudgetPeriodSummaryResponse,
  type BudgetPeriodWeeklyAnalyticsResponse,
  type BudgetPeriodWrappedResponse,
  type BulkUpdateFeedbackStatusDto,
  type BulkUpdateFeedbackStatusResponse,
  type Category,
  type ChangePasswordDto,
  type CreateBudgetPeriodDto,
  type CreateCategoryDto,
  type CreateFeedbackDto,
  type CreateFeedbackResponse,
  type CreateRecurringTransactionDto,
  type CreateSavingsGoalDto,
  type CreateTransactionDto,
  type Feedback,
  type ForgotPasswordDto,
  type ForgotPasswordResponse,
  type LoginDto,
  type Notification,
  type PaginatedNotificationsResponse,
  type PaginatedResponse,
  type PruneActivityLogsResponse,
  type PublishedThemeRecord,
  type QueryAdminActivityLogsDto,
  type QueryAdminFeedbackDto,
  type QueryAdminUsersDto,
  type QueryNotificationsDto,
  type QueryTransactionsDto,
  type RecurringTransaction,
  type RefreshResponse,
  type RegisterDto,
  type ResetPasswordDto,
  type SavingsGoal,
  type TopUpSavingsGoalDto,
  type Transaction,
  type UpdateBudgetDto,
  type UpdateBudgetPeriodDto,
  type UpdateCategoryDto,
  type UpdateFeedbackStatusDto,
  type UpdatePublishedThemeStatusDto,
  type UpdateRecurringTransactionDto,
  type UpdateSavingsGoalDto,
  type UpdateTransactionDto,
  type UpdateUserDto,
  type UpsertBudgetDto,
  type UpsertPublishedThemeDto,
  type User,
  type UserDataExportResponse,
  type WithdrawSavingsGoalDto,
} from '@shared/types';
import { apiClient } from './client';

export const authApi = {
  async register(dto: RegisterDto): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>(API_PATHS.AUTH.REGISTER, dto);
    return data;
  },
  async login(dto: LoginDto): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>(API_PATHS.AUTH.LOGIN, dto);
    return data;
  },
  async refresh(refreshToken: string): Promise<RefreshResponse> {
    const { data } = await apiClient.post<RefreshResponse>(API_PATHS.AUTH.REFRESH, {
      refresh_token: refreshToken,
    });
    return data;
  },
  async logout(refreshToken: string): Promise<void> {
    await apiClient.post(API_PATHS.AUTH.LOGOUT, { refresh_token: refreshToken });
  },
  async changePassword(dto: ChangePasswordDto): Promise<void> {
    await apiClient.post(API_PATHS.AUTH.CHANGE_PASSWORD, dto);
  },
  async forgotPassword(dto: ForgotPasswordDto): Promise<ForgotPasswordResponse> {
    const { data } = await apiClient.post<ForgotPasswordResponse>(
      API_PATHS.AUTH.FORGOT_PASSWORD,
      dto,
    );
    return data;
  },
  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>(
      API_PATHS.AUTH.RESET_PASSWORD,
      dto,
    );
    return data;
  },
};

export const usersApi = {
  async getMe(): Promise<User> {
    const { data } = await apiClient.get<User>(API_PATHS.USERS.ME);
    return data;
  },
  async updateMe(dto: UpdateUserDto): Promise<User> {
    const { data } = await apiClient.patch<User>(API_PATHS.USERS.ME, dto);
    return data;
  },
  async exportData(): Promise<UserDataExportResponse> {
    const { data } = await apiClient.get<UserDataExportResponse>(API_PATHS.USERS.EXPORT);
    return data;
  },
  async deleteMe(): Promise<void> {
    await apiClient.delete(API_PATHS.USERS.ME);
  },
};

export const categoriesApi = {
  async list(): Promise<Category[]> {
    const { data } = await apiClient.get<Category[]>(API_PATHS.CATEGORIES.BASE);
    return data;
  },
  async create(dto: CreateCategoryDto): Promise<Category> {
    const { data } = await apiClient.post<Category>(API_PATHS.CATEGORIES.BASE, dto);
    return data;
  },
  async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    const { data } = await apiClient.patch<Category>(API_PATHS.CATEGORIES.BY_ID(id), dto);
    return data;
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(API_PATHS.CATEGORIES.BY_ID(id));
  },
};

export const budgetPeriodsApi = {
  async list(): Promise<BudgetPeriod[]> {
    const { data } = await apiClient.get<BudgetPeriod[]>(API_PATHS.BUDGET_PERIODS.BASE);
    return data;
  },
  async getCurrent(): Promise<BudgetPeriod | null> {
    const { data } = await apiClient.get<BudgetPeriod | null>(API_PATHS.BUDGET_PERIODS.CURRENT);
    return data || null;
  },
  async create(dto: CreateBudgetPeriodDto): Promise<BudgetPeriod> {
    const { data } = await apiClient.post<BudgetPeriod>(API_PATHS.BUDGET_PERIODS.BASE, dto);
    return data;
  },
  async update(id: string, dto: UpdateBudgetPeriodDto): Promise<BudgetPeriod> {
    const { data } = await apiClient.patch<BudgetPeriod>(API_PATHS.BUDGET_PERIODS.BY_ID(id), dto);
    return data;
  },
  async close(id: string): Promise<BudgetPeriod> {
    const { data } = await apiClient.patch<BudgetPeriod>(API_PATHS.BUDGET_PERIODS.CLOSE(id));
    return data;
  },
  async getBudgets(id: string): Promise<Budget[]> {
    const { data } = await apiClient.get<Budget[]>(API_PATHS.BUDGET_PERIODS.BUDGETS(id));
    return data;
  },
  async upsertBudget(id: string, dto: UpsertBudgetDto): Promise<Budget> {
    const { data } = await apiClient.post<Budget>(API_PATHS.BUDGET_PERIODS.BUDGETS(id), dto);
    return data;
  },
  async copyBudgets(targetPeriodId: string, sourcePeriodId: string): Promise<Budget[]> {
    const { data } = await apiClient.post<Budget[]>(
      API_PATHS.BUDGET_PERIODS.COPY_BUDGETS(targetPeriodId),
      { source_period_id: sourcePeriodId },
    );
    return data;
  },
  async getSummary(id: string): Promise<BudgetPeriodSummaryResponse> {
    const { data } = await apiClient.get<BudgetPeriodSummaryResponse>(
      API_PATHS.BUDGET_PERIODS.SUMMARY(id),
    );
    return data;
  },
  async getWeeklyAnalytics(id: string): Promise<BudgetPeriodWeeklyAnalyticsResponse> {
    const { data } = await apiClient.get<BudgetPeriodWeeklyAnalyticsResponse>(
      API_PATHS.BUDGET_PERIODS.WEEKLY_ANALYTICS(id),
    );
    return data;
  },
  async getWrapped(id: string): Promise<BudgetPeriodWrappedResponse> {
    const { data } = await apiClient.get<BudgetPeriodWrappedResponse>(
      API_PATHS.BUDGET_PERIODS.WRAPPED(id),
    );
    return data;
  },
};

export const budgetsApi = {
  async update(id: string, dto: UpdateBudgetDto): Promise<Budget> {
    const { data } = await apiClient.patch<Budget>(API_PATHS.BUDGETS.BY_ID(id), dto);
    return data;
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(API_PATHS.BUDGETS.BY_ID(id));
  },
};

export const transactionsApi = {
  async list(query: QueryTransactionsDto = {}): Promise<PaginatedResponse<Transaction>> {
    const params: Record<string, string | number> = {};
    if (query.category_id) params.category_id = query.category_id;
    if (query.type) params.type = query.type;
    if (query.budget_period_id) params.budget_period_id = query.budget_period_id;
    if (query.search?.trim()) params.search = query.search.trim();
    if (query.from) params.from = query.from;
    if (query.to) params.to = query.to;
    if (typeof query.min_amount === 'number' && Number.isFinite(query.min_amount)) {
      params.min_amount = query.min_amount;
    }
    if (typeof query.max_amount === 'number' && Number.isFinite(query.max_amount)) {
      params.max_amount = query.max_amount;
    }
    if (query.sort) params.sort = query.sort;
    if (query.page) params.page = query.page;
    if (query.limit) params.limit = query.limit;

    const { data } = await apiClient.get<PaginatedResponse<Transaction>>(
      API_PATHS.TRANSACTIONS.BASE,
      { params },
    );
    return data;
  },
  async getById(id: string): Promise<Transaction> {
    const { data } = await apiClient.get<Transaction>(API_PATHS.TRANSACTIONS.BY_ID(id));
    return data;
  },
  async create(dto: CreateTransactionDto): Promise<Transaction> {
    const { data } = await apiClient.post<Transaction>(API_PATHS.TRANSACTIONS.BASE, dto);
    return data;
  },
  async update(id: string, dto: UpdateTransactionDto): Promise<Transaction> {
    const { data } = await apiClient.patch<Transaction>(API_PATHS.TRANSACTIONS.BY_ID(id), dto);
    return data;
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(API_PATHS.TRANSACTIONS.BY_ID(id));
  },
};

export const recurringApi = {
  async list(): Promise<RecurringTransaction[]> {
    const { data } = await apiClient.get<RecurringTransaction[]>(
      API_PATHS.RECURRING_TRANSACTIONS.BASE,
    );
    return data;
  },
  async create(dto: CreateRecurringTransactionDto): Promise<RecurringTransaction> {
    const { data } = await apiClient.post<RecurringTransaction>(
      API_PATHS.RECURRING_TRANSACTIONS.BASE,
      dto,
    );
    return data;
  },
  async update(id: string, dto: UpdateRecurringTransactionDto): Promise<RecurringTransaction> {
    const { data } = await apiClient.patch<RecurringTransaction>(
      API_PATHS.RECURRING_TRANSACTIONS.BY_ID(id),
      dto,
    );
    return data;
  },
  async apply(id: string): Promise<{ transaction: Transaction; recurring: RecurringTransaction }> {
    const { data } = await apiClient.post<{
      transaction: Transaction;
      recurring: RecurringTransaction;
    }>(API_PATHS.RECURRING_TRANSACTIONS.APPLY(id));
    return data;
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(API_PATHS.RECURRING_TRANSACTIONS.BY_ID(id));
  },
};

export const savingsGoalsApi = {
  async list(): Promise<SavingsGoal[]> {
    const { data } = await apiClient.get<SavingsGoal[]>(API_PATHS.SAVINGS_GOALS.BASE);
    return data;
  },
  async create(dto: CreateSavingsGoalDto): Promise<SavingsGoal> {
    const { data } = await apiClient.post<SavingsGoal>(API_PATHS.SAVINGS_GOALS.BASE, dto);
    return data;
  },
  async update(id: string, dto: UpdateSavingsGoalDto): Promise<SavingsGoal> {
    const { data } = await apiClient.patch<SavingsGoal>(API_PATHS.SAVINGS_GOALS.BY_ID(id), dto);
    return data;
  },
  async topUp(id: string, dto: TopUpSavingsGoalDto): Promise<SavingsGoal> {
    const { data } = await apiClient.post<SavingsGoal>(API_PATHS.SAVINGS_GOALS.TOP_UP(id), dto);
    return data;
  },
  async withdraw(id: string, dto: WithdrawSavingsGoalDto): Promise<SavingsGoal> {
    const { data } = await apiClient.post<SavingsGoal>(API_PATHS.SAVINGS_GOALS.WITHDRAW(id), dto);
    return data;
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(API_PATHS.SAVINGS_GOALS.BY_ID(id));
  },
};

export const notificationsApi = {
  async list(query: QueryNotificationsDto = {}): Promise<PaginatedNotificationsResponse> {
    const params: Record<string, string | number | boolean> = {};
    if (typeof query.is_read === 'boolean') params.is_read = query.is_read;
    if (query.page) params.page = query.page;
    if (query.limit) params.limit = query.limit;

    const { data } = await apiClient.get<PaginatedNotificationsResponse>(
      API_PATHS.NOTIFICATIONS.BASE,
      { params },
    );
    return data;
  },
  async markRead(id: string): Promise<Notification> {
    const { data } = await apiClient.patch<Notification>(API_PATHS.NOTIFICATIONS.READ(id));
    return data;
  },
  async markAllRead(): Promise<{ success: boolean }> {
    const { data } = await apiClient.patch<{ success: boolean }>(API_PATHS.NOTIFICATIONS.READ_ALL);
    return data;
  },
};

export const feedbackApi = {
  async create(dto: CreateFeedbackDto): Promise<CreateFeedbackResponse> {
    const { data } = await apiClient.post<CreateFeedbackResponse>(API_PATHS.FEEDBACK.BASE, dto);
    return data;
  },
  async listMine(query: { page?: number; limit?: number } = {}): Promise<PaginatedResponse<Feedback>> {
    const { data } = await apiClient.get<PaginatedResponse<Feedback>>(API_PATHS.FEEDBACK.MINE, {
      params: { page: query.page ?? 1, limit: query.limit ?? 10 },
    });
    return data;
  },
};

export const adminApi = {
  async getOverview(): Promise<AdminOverviewResponse> {
    const { data } = await apiClient.get<AdminOverviewResponse>(API_PATHS.ADMIN.OVERVIEW);
    return data;
  },
  async listUsers(query: QueryAdminUsersDto = {}): Promise<PaginatedResponse<AdminUserSummary>> {
    const params: Record<string, string | number> = {
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    };
    if (query.search?.trim()) params.search = query.search.trim();
    if (query.activity && query.activity !== 'all') params.activity = query.activity;
    if (query.sort) params.sort = query.sort;
    const { data } = await apiClient.get<PaginatedResponse<AdminUserSummary>>(
      API_PATHS.ADMIN.USERS,
      { params },
    );
    return data;
  },
  async listFeedback(
    query: QueryAdminFeedbackDto = {},
  ): Promise<PaginatedResponse<AdminFeedbackItem>> {
    const params: Record<string, string | number> = {
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    };
    if (query.search?.trim()) params.search = query.search.trim();
    if (query.status) params.status = query.status;
    if (query.category) params.category = query.category;
    const { data } = await apiClient.get<PaginatedResponse<AdminFeedbackItem>>(
      API_PATHS.ADMIN.FEEDBACK,
      { params },
    );
    return data;
  },
  async updateFeedbackStatus(
    id: string,
    dto: UpdateFeedbackStatusDto,
  ): Promise<AdminFeedbackItem> {
    const { data } = await apiClient.patch<AdminFeedbackItem>(
      API_PATHS.ADMIN.FEEDBACK_STATUS(id),
      dto,
    );
    return data;
  },
  async bulkUpdateFeedbackStatus(
    dto: BulkUpdateFeedbackStatusDto,
  ): Promise<BulkUpdateFeedbackStatusResponse> {
    const { data } = await apiClient.patch<BulkUpdateFeedbackStatusResponse>(
      API_PATHS.ADMIN.FEEDBACK_BULK_STATUS,
      dto,
    );
    return data;
  },
  async broadcastAnnouncement(
    dto: BroadcastAnnouncementDto,
  ): Promise<BroadcastAnnouncementResponse> {
    const { data } = await apiClient.post<BroadcastAnnouncementResponse>(
      API_PATHS.ADMIN.BROADCAST_ANNOUNCEMENT,
      dto,
    );
    return data;
  },
  async listThemes(): Promise<{ data: PublishedThemeRecord[] }> {
    const { data } = await apiClient.get<{ data: PublishedThemeRecord[] }>(API_PATHS.ADMIN.THEMES);
    return data;
  },
  async upsertTheme(dto: UpsertPublishedThemeDto): Promise<PublishedThemeRecord> {
    const { data } = await apiClient.post<PublishedThemeRecord>(API_PATHS.ADMIN.THEMES, dto);
    return data;
  },
  async updateThemeStatus(
    id: string,
    dto: UpdatePublishedThemeStatusDto,
  ): Promise<PublishedThemeRecord> {
    const { data } = await apiClient.patch<PublishedThemeRecord>(
      API_PATHS.ADMIN.THEME_STATUS(id),
      dto,
    );
    return data;
  },
  async removeTheme(id: string): Promise<{ deleted: boolean; id: string }> {
    const { data } = await apiClient.delete<{ deleted: boolean; id: string }>(
      API_PATHS.ADMIN.THEME_BY_ID(id),
    );
    return data;
  },
  async listActivityLogs(
    query: QueryAdminActivityLogsDto = {},
  ): Promise<PaginatedResponse<AdminActivityLogItem>> {
    const params: Record<string, string | number> = {
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    };
    if (query.category) params.category = query.category;
    if (query.action?.trim()) params.action = query.action.trim();
    if (query.search?.trim()) params.search = query.search.trim();
    if (query.days) params.days = query.days;
    const { data } = await apiClient.get<PaginatedResponse<AdminActivityLogItem>>(
      API_PATHS.ADMIN.ACTIVITY_LOGS,
      { params },
    );
    return data;
  },
  async pruneActivityLogs(retentionDays = 90): Promise<PruneActivityLogsResponse> {
    const { data } = await apiClient.post<PruneActivityLogsResponse>(
      API_PATHS.ADMIN.ACTIVITY_LOGS_PRUNE,
      { retention_days: retentionDays },
    );
    return data;
  },
};

export const themesApi = {
  async listPublic(): Promise<{ data: PublishedThemeRecord[] }> {
    const { data } = await apiClient.get<{ data: PublishedThemeRecord[] }>(
      API_PATHS.THEMES.PUBLIC,
    );
    return data;
  },
};
