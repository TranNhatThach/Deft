import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import { GoalsPage } from '@/pages/GoalsPage';
import { OverviewPage } from '@/pages/OverviewPage';

const mockGoalsList = vi.fn();
const mockGetSummary = vi.fn();
const mockGetWeekly = vi.fn();
const mockOpenDrawer = vi.fn();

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
  bumpRevision: vi.fn(),
  refreshWorkspace: vi.fn(),
  openDrawer: mockOpenDrawer,
};

vi.mock('@/contexts/WorkspaceContext', () => ({
  useWorkspace: () => mockWorkspaceState,
}));

describe('OverviewPage and GoalsPage states', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockWorkspaceState = {
      periods: [],
      categories: [],
      currentPeriod: null,
      selectedPeriodId: null,
      setSelectedPeriodId: vi.fn(),
      loadingWorkspace: false,
      workspaceRevision: 0,
      bumpRevision: vi.fn(),
      refreshWorkspace: vi.fn(),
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
});
