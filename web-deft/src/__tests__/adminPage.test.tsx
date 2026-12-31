import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminPage } from '@/pages/AdminPage';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';

const authMock = { user: { id: 'u-admin', email: 'admin@deft.vn', is_admin: true } as any };
const adminApiMock = {
  getOverview: vi.fn(),
  listFeedback: vi.fn(),
  listUsers: vi.fn(),
  updateFeedbackStatus: vi.fn(),
  bulkUpdateFeedbackStatus: vi.fn(),
  broadcastAnnouncement: vi.fn(),
  listThemes: vi.fn(),
  upsertTheme: vi.fn(),
  updateThemeStatus: vi.fn(),
  removeTheme: vi.fn(),
  listActivityLogs: vi.fn(),
  pruneActivityLogs: vi.fn(),
};

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => authMock,
}));

vi.mock('@/api/services', () => ({
  adminApi: {
    getOverview: (...args: any[]) => adminApiMock.getOverview(...args),
    listFeedback: (...args: any[]) => adminApiMock.listFeedback(...args),
    listUsers: (...args: any[]) => adminApiMock.listUsers(...args),
    updateFeedbackStatus: (...args: any[]) => adminApiMock.updateFeedbackStatus(...args),
    bulkUpdateFeedbackStatus: (...args: any[]) => adminApiMock.bulkUpdateFeedbackStatus(...args),
    broadcastAnnouncement: (...args: any[]) => adminApiMock.broadcastAnnouncement(...args),
    listThemes: (...args: any[]) => adminApiMock.listThemes(...args),
    upsertTheme: (...args: any[]) => adminApiMock.upsertTheme(...args),
    updateThemeStatus: (...args: any[]) => adminApiMock.updateThemeStatus(...args),
    removeTheme: (...args: any[]) => adminApiMock.removeTheme(...args),
    listActivityLogs: (...args: any[]) => adminApiMock.listActivityLogs(...args),
    pruneActivityLogs: (...args: any[]) => adminApiMock.pruneActivityLogs(...args),
  },
  themesApi: {
    listPublic: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
  BarChart: ({ children }: any) => <div>{children}</div>,
  Bar: () => null,
  CartesianGrid: () => null,
  Legend: () => null,
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));

function renderPage() {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AdminPage />
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('AdminPage (Universal Standard + DEFT v3)', () => {
  beforeEach(() => {
    authMock.user = { id: 'u-admin', email: 'admin@deft.vn', is_admin: true };
    Object.values(adminApiMock).forEach((fn) => fn.mockReset());

    adminApiMock.listThemes.mockResolvedValue({ data: [] });
    adminApiMock.listActivityLogs.mockResolvedValue({
      data: [
        {
          id: 'act-1',
          user_id: 'u-1',
          category: 'auth',
          action: 'auth.login',
          platform: 'web',
          metadata: null,
          created_at: '2026-12-30T10:00:00.000Z',
          actor: { display_name: 'Minh Anh', masked_email: 'mi***@deft.vn' },
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });
    adminApiMock.pruneActivityLogs.mockResolvedValue({
      deleted_count: 5,
      retention_days: 90,
      cutoff_date: '2026-10-01T00:00:00.000Z',
    });
    adminApiMock.upsertTheme.mockResolvedValue({
      id: 'ai-beta-spring-mint',
      name: 'Beta Spring Mint',
      status: 'published',
      manifest: {},
      published_at: '2026-12-25T10:00:00.000Z',
      created_at: '2026-12-25T10:00:00.000Z',
      updated_at: '2026-12-25T10:00:00.000Z',
    });
    adminApiMock.getOverview.mockResolvedValue({
      totals: {
        users: 10,
        new_users_7d: 3,
        active_users_7d: 4,
        transactions: 52,
        budget_periods: 12,
        savings_goals: 7,
        recurring_transactions: 5,
        feedback_total: 1,
        feedback_open: 1,
        feedback_open_bugs: 1,
        feedback_triaged: 0,
        feedback_resolved: 0,
        feedback_dismissed: 0,
      },
      adoption: {
        users_with_period: 8,
        users_with_transaction: 7,
        users_with_goal: 4,
        users_with_recurring: 3,
        users_with_notifications: 9,
      },
      feedback_by_category: { bug: 1, ux: 0, feature: 0, other: 0 },
      theme_distribution: [{ pack_id: 'winter-frost', count: 6 }],
      mode_distribution: { light: 7, dark: 3, unset: 0 },
      runtime: {
        environment: 'production',
        db_latency_ms: 14,
        mail_configured: true,
        feedback_notify_configured: true,
        turnstile_configured: false,
        admin_count: 2,
      },
      signups_last_7_days: [{ date: '2026-12-25', count: 2 }],
      activity_last_14_days: [{ date: '2026-12-25', signups: 2, transactions: 9 }],
    });
    adminApiMock.listFeedback.mockResolvedValue({
      data: [
        {
          id: 'fb-1',
          user_id: 'u-1',
          category: 'bug',
          message: 'Biểu đồ hơi sát lề trên mobile',
          page_path: '/analytics',
          app_platform: 'web',
          status: 'open',
          created_at: '2026-12-25T10:00:00.000Z',
          updated_at: '2026-12-25T10:00:00.000Z',
          reporter: { display_name: 'Minh Anh', masked_email: 'mi***@deft.vn' },
        },
      ],
      total: 1,
      page: 1,
      limit: 12,
      totalPages: 1,
    });
    adminApiMock.listUsers.mockResolvedValue({
      data: [
        {
          id: 'u-1',
          display_name: 'Minh Anh',
          masked_email: 'mi***@deft.vn',
          currency: 'VND',
          notifications_enabled: true,
          last_active_at: '2026-12-25T08:00:00.000Z',
          created_at: '2026-12-01T00:00:00.000Z',
          counts: {
            transactions: 5,
            budget_periods: 1,
            savings_goals: 2,
            recurring_transactions: 1,
            feedbacks: 1,
          },
        },
      ],
      total: 1,
      page: 1,
      limit: 15,
      totalPages: 1,
    });
  });

  it('blocks non-admin users cleanly without querying admin endpoints', () => {
    authMock.user = { id: 'u-normal', email: 'user@deft.vn', is_admin: false };
    renderPage();
    expect(screen.getByText('Không có quyền truy cập')).toBeInTheDocument();
    expect(adminApiMock.getOverview).not.toHaveBeenCalled();
  });

  it('supports keyboard-accessible feedback inspector, bulk dismiss confirmation, and Escape close', async () => {
    adminApiMock.bulkUpdateFeedbackStatus.mockResolvedValue({ updated_count: 1, status: 'dismissed' });
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Hộp góp ý/ })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('tab', { name: /Hộp góp ý/ }));

    await waitFor(() => {
      expect(screen.getByText('Biểu đồ hơi sát lề trên mobile')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Biểu đồ hơi sát lề trên mobile'));
    expect(screen.getByText('Chi tiết góp ý')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText('Chi tiết góp ý')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Chọn góp ý fb-1'));
    fireEvent.click(screen.getByRole('button', { name: 'Đóng hàng loạt' }));
    expect(screen.getByText('Xác nhận đóng hàng loạt')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Đóng hàng loạt' }).slice(-1)[0]);

    await waitFor(() => {
      expect(adminApiMock.bulkUpdateFeedbackStatus).toHaveBeenCalledWith({
        ids: ['fb-1'],
        status: 'dismissed',
      });
    });
  });

  it('renders Theme Studio tab with real preference analytics, validator, and live publish', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Giao diện & Theme' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Giao diện & Theme' }));
    expect(screen.getByText('Phân bổ ThemeSkin V2 thực tế')).toBeInTheDocument();
    expect(screen.getByText('Xưởng kiểm định & phát hành Theme mới')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Phát hành cho mọi người' }));
    await waitFor(() => {
      expect(adminApiMock.upsertTheme).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'published' }),
      );
    });
  });

  it('validates and confirms before sending broadcast announcement', async () => {
    adminApiMock.broadcastAnnouncement.mockResolvedValue({
      sent_count: 9,
      audience: 'notifications_on',
    });
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Thông báo hệ thống' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Thông báo hệ thống' }));

    fireEvent.change(screen.getByLabelText('Tiêu đề thông báo'), { target: { value: 'Cập nhật v2' } });
    fireEvent.change(screen.getByLabelText('Nội dung thông báo'), {
      target: { value: 'Đã ra mắt theme mới và hộp góp ý.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Xem xác nhận & gửi/ }));

    expect(screen.getByText('Xác nhận phát thông báo hệ thống')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận gửi' }));

    await waitFor(() => {
      expect(adminApiMock.broadcastAnnouncement).toHaveBeenCalledWith({
        title: 'Cập nhật v2',
        message: 'Đã ra mắt theme mới và hộp góp ý.',
        audience: 'notifications_on',
      });
    });
  });

  it('renders forbidden screen if backend returns 403 even when client thinks is_admin=true', async () => {
    adminApiMock.getOverview.mockRejectedValue({ response: { status: 403 } });
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Không có quyền truy cập')).toBeInTheDocument();
    });
  });

  it('renders Activity Log tab, filters by category, and confirms pruning old logs', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Nhật ký hoạt động' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Nhật ký hoạt động' }));

    expect((await screen.findAllByText('Đăng nhập')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('mi***@deft.vn').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Tài khoản' }));
    await waitFor(() => {
      expect(adminApiMock.listActivityLogs).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'auth' }),
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /Dọn log/ }));
    expect(screen.getByText('Dọn nhật ký cũ hơn 90 ngày?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dọn ngay' }));

    await waitFor(() => {
      expect(adminApiMock.pruneActivityLogs).toHaveBeenCalledWith(90);
    });
  });
});
