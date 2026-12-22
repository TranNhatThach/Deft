import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RecurringTransaction } from '@shared/types';
import { ToastProvider } from '@/contexts/ToastContext';
import { getDueRecurringItems } from '@/components/DueRecurringBanner';
import { resolveBudgetsTab } from '@/pages/BudgetsPage';
import { GoalsPage } from '@/pages/GoalsPage';
import { OverviewPage } from '@/pages/OverviewPage';

const mockGoalsList = vi.fn();
const mockGetSummary = vi.fn();
const mockGetWeekly = vi.fn();
const mockRecurringList = vi.fn();
const mockRecurringApply = vi.fn();
const mockOpenDrawer = vi.fn();
const mockBumpRevision = vi.fn();
const mockRefreshUnreadCount = vi.fn();

vi.mock('@/api/services', () => ({
  savingsGoalsApi: {
    list: (...args: unknown[]) => mockGoalsList(...args),
    remove: vi.fn(),
    topUp: vi.fn(),
  },
  budgetPeriodsApi: {
    getSummary: (...args: unknown[]) => mockGetSummary(...args),
    getWeeklyAnalytics: (...args: unknown[]) => mockGetWeekly(...args),
  },
  notificationsApi: {
    list: vi.fn().mockResolvedValue({ data: [], total: 0, page: 1, limit: 4, totalPages: 1, unreadCount: 0 }),
  },
  transactionsApi: {
    list: vi.fn().mockResolvedValue({ data: [], total: 0, page: 1, limit: 5, totalPages: 1 }),
  },
  recurringApi: {
    list: (...args: unknown[]) => mockRecurringList(...args),
    apply: (...args: unknown[]) => mockRecurringApply(...args),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', email: 'a@b.com', display_name: 'A', currency: 'VND', created_at: '', updated_at: '' },
  }),
}));

let mockWorkspaceState = {
  periods: [] as unknown[],
  categories: [] as unknown[],
  currentPeriod: null as unknown,
  selectedPeriodId: null as string | null,
  setSelectedPeriodId: vi.fn(),
  loadingWorkspace: false,
  workspaceRevision: 0,
  bumpRevision: mockBumpRevision,
  refreshWorkspace: vi.fn(),
  refreshUnreadCount: mockRefreshUnreadCount,
  openDrawer: mockOpenDrawer,
};

vi.mock('@/contexts/WorkspaceContext', () => ({
  useWorkspace: () => mockWorkspaceState,
}));

const SAMPLE_SUMMARY = {
  budget_period: {
    id: 'p1',
    user_id: 'u1',
    start_date: '2026-12-01',
    end_date: '2026-12-31',
    status: 'open',
    total_limit: 5_000_000,
    created_at: '2026-12-01T00:00:00.000Z',
  },
  total_limit: 5_000_000,
  total_spent: 1_500_000,
  total_income: 6_000_000,
  remaining: 3_500_000,
  cash_remaining: 4_500_000,
  percent_used: 30,
  burn_rate_per_day: 100_000,
  forecast_days_left: 35,
  by_category: [],
};

const DUE_RECURRING_ITEM: RecurringTransaction = {
  id: 'rec-1',
  user_id: 'u1',
  category_id: 'cat-1',
  amount: 1_500_000,
  type: 'expense',
  note: 'Tiền trọ tháng 12',
  frequency: 'monthly',
  next_due_date: '2020-01-01',
  is_active: true,
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
};

function setupActivePeriodWorkspace() {
  mockWorkspaceState = {
    periods: [SAMPLE_SUMMARY.budget_period],
    categories: [],
    currentPeriod: SAMPLE_SUMMARY.budget_period,
    selectedPeriodId: 'p1',
    setSelectedPeriodId: vi.fn(),
    loadingWorkspace: false,
    workspaceRevision: 0,
    bumpRevision: mockBumpRevision,
    refreshWorkspace: vi.fn(),
    refreshUnreadCount: mockRefreshUnreadCount,
    openDrawer: mockOpenDrawer,
  };
  mockGetSummary.mockResolvedValue(SAMPLE_SUMMARY);
  mockGetWeekly.mockResolvedValue({ weeks: [], burn_rate_per_day: 100_000, forecast_days_left: 35 });
  mockGoalsList.mockResolvedValue([]);
}

describe('OverviewPage and GoalsPage states', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGoalsList.mockReset();
    mockGetSummary.mockReset();
    mockGetWeekly.mockReset();
    mockRecurringList.mockReset().mockResolvedValue([]);
    mockRecurringApply.mockReset();
    mockWorkspaceState = {
      periods: [],
      categories: [],
      currentPeriod: null,
      selectedPeriodId: null,
      setSelectedPeriodId: vi.fn(),
      loadingWorkspace: false,
      workspaceRevision: 0,
      bumpRevision: mockBumpRevision,
      refreshWorkspace: vi.fn(),
      refreshUnreadCount: mockRefreshUnreadCount,
      openDrawer: mockOpenDrawer,
    };
  });

  it('GoalsPage shows loading skeleton, then empty state with Create CTA', async () => {
    mockGoalsList.mockResolvedValueOnce([]);
    render(
      <ToastProvider>
        <MemoryRouter>
          <GoalsPage />
        </MemoryRouter>
      </ToastProvider>,
    );

    expect(screen.getByLabelText('Đang tải mục tiêu')).toBeInTheDocument();
    expect(await screen.findByText('Chưa có mục tiêu tiết kiệm nào')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tạo mục tiêu đầu tiên/i }));
    expect(mockOpenDrawer).toHaveBeenCalledWith({ type: 'goal' });
  });

  it('GoalsPage shows error banner and retries cleanly', async () => {
    mockGoalsList
      .mockRejectedValueOnce(new Error('Mất kết nối máy chủ'))
      .mockResolvedValueOnce([
        {
          id: 'g1',
          user_id: 'u1',
          name: 'Quỹ dự phòng',
          target_amount: 10000000,
          saved_amount: 2500000,
          progress_percent: 25,
          remaining_amount: 7500000,
          deadline: '2027-06-01',
          created_at: '2026-12-01',
          updated_at: '2026-12-01',
        },
      ]);

    render(
      <ToastProvider>
        <MemoryRouter>
          <GoalsPage />
        </MemoryRouter>
      </ToastProvider>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Mất kết nối máy chủ');
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => {
      expect(screen.getByText('Quỹ dự phòng')).toBeInTheDocument();
    });
  });

  it('OverviewPage shows 30s student onboarding wizard when no budget period exists', () => {
    render(
      <ToastProvider>
        <MemoryRouter>
          <OverviewPage />
        </MemoryRouter>
      </ToastProvider>,
    );

    expect(screen.getByText('Chọn ngân sách tháng đầu tiên của bạn')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tiêu chuẩn/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tùy chỉnh ngày kỳ thủ công/i })).toBeInTheDocument();
  });

  it('OverviewPage surfaces due recurring bills banner and posts 1-click apply cleanly (Happy Path)', async () => {
    setupActivePeriodWorkspace();
    mockRecurringList
      .mockResolvedValueOnce([DUE_RECURRING_ITEM])
      .mockResolvedValueOnce([{ ...DUE_RECURRING_ITEM, next_due_date: '2099-01-01' }]);
    mockRecurringApply.mockResolvedValueOnce({
      transaction: { id: 'tx-1', formatted_amount: '1.500.000 ₫' },
      recurring: { ...DUE_RECURRING_ITEM, next_due_date: '2099-01-01' },
    });

    render(
      <ToastProvider>
        <MemoryRouter>
          <OverviewPage />
        </MemoryRouter>
      </ToastProvider>,
    );

    const banner = await screen.findByLabelText('Hóa đơn định kỳ đến hạn');
    expect(within(banner).getByText('1 giao dịch định kỳ đến hạn')).toBeInTheDocument();
    expect(within(banner).getByText('Tiền trọ tháng 12')).toBeInTheDocument();
    expect(within(banner).getByRole('link', { name: /Xem tất cả/i })).toHaveAttribute(
      'href',
      '/budgets?tab=recurring',
    );

    fireEvent.click(within(banner).getByRole('button', { name: /Ghi ngay/i }));

    await waitFor(() => {
      expect(mockRecurringApply).toHaveBeenCalledWith('rec-1');
      expect(mockBumpRevision).toHaveBeenCalledTimes(1);
      expect(mockRefreshUnreadCount).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(screen.queryByText('1 giao dịch định kỳ đến hạn')).not.toBeInTheDocument();
    });
  });

  it('OverviewPage hides banner for inactive/future recurring bills and filters deterministically (Boundary)', async () => {
    const filtered = getDueRecurringItems(
      [
        { ...DUE_RECURRING_ITEM, id: 'inactive', is_active: false, next_due_date: '2026-12-01' },
        { ...DUE_RECURRING_ITEM, id: 'future', is_active: true, next_due_date: '2026-12-23' },
        { ...DUE_RECURRING_ITEM, id: 'invalid', is_active: true, next_due_date: 'not-a-date' },
        { ...DUE_RECURRING_ITEM, id: 'later-due', is_active: true, next_due_date: '2026-12-22' },
        { ...DUE_RECURRING_ITEM, id: 'earlier-due', is_active: true, next_due_date: '2026-12-10' },
      ],
      '2026-12-22',
    );
    expect(filtered.map((item) => item.id)).toEqual(['earlier-due', 'later-due']);
    expect(resolveBudgetsTab('recurring')).toBe('recurring');
    expect(resolveBudgetsTab('categories')).toBe('categories');
    expect(resolveBudgetsTab('invalid-tab')).toBe('budgets');
    expect(resolveBudgetsTab(null)).toBe('budgets');

    setupActivePeriodWorkspace();
    mockRecurringList.mockResolvedValueOnce([
      { ...DUE_RECURRING_ITEM, id: 'inactive', is_active: false },
      { ...DUE_RECURRING_ITEM, id: 'future', next_due_date: '2099-05-01' },
    ]);

    render(
      <ToastProvider>
        <MemoryRouter>
          <OverviewPage />
        </MemoryRouter>
      </ToastProvider>,
    );

    expect(await screen.findByText('Ngân sách còn lại')).toBeInTheDocument();
    expect(screen.queryByLabelText('Hóa đơn định kỳ đến hạn')).not.toBeInTheDocument();
  });

  it('OverviewPage degrades gracefully when recurringApi.list fails (Fault Injection)', async () => {
    setupActivePeriodWorkspace();
    mockRecurringList.mockRejectedValueOnce(new Error('Service unavailable'));

    render(
      <ToastProvider>
        <MemoryRouter>
          <OverviewPage />
        </MemoryRouter>
      </ToastProvider>,
    );

    expect(await screen.findByText('Ngân sách còn lại')).toBeInTheDocument();
    expect(screen.queryByLabelText('Hóa đơn định kỳ đến hạn')).not.toBeInTheDocument();
  });

  it('OverviewPage reports error toast and re-enables button if recurringApi.apply fails (Liveness)', async () => {
    setupActivePeriodWorkspace();
    mockRecurringList.mockResolvedValueOnce([DUE_RECURRING_ITEM]);
    mockRecurringApply.mockRejectedValueOnce(new Error('Kỳ ngân sách hiện tại đã đóng'));

    render(
      <ToastProvider>
        <MemoryRouter>
          <OverviewPage />
        </MemoryRouter>
      </ToastProvider>,
    );

    const applyBtn = await screen.findByRole('button', { name: /Ghi ngay/i });
    fireEvent.click(applyBtn);

    expect(await screen.findByText('Không thể ghi giao dịch định kỳ')).toBeInTheDocument();
    expect(screen.getByText('Kỳ ngân sách hiện tại đã đóng')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Ghi ngay/i })).not.toBeDisabled();
    });
    expect(mockBumpRevision).not.toHaveBeenCalled();
  });
});
