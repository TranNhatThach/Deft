import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Notification } from '@shared/types';
import { getNotificationTier } from '@/utils/analytics';
import { ToastProvider } from '@/contexts/ToastContext';
import { NotificationsPage } from '@/pages/NotificationsPage';

const mockList = vi.fn();
const mockMarkRead = vi.fn();
const mockMarkAllRead = vi.fn();
const mockSetUnreadCount = vi.fn();

vi.mock('@/api/services', () => ({
  notificationsApi: {
    list: (...args: unknown[]) => mockList(...args),
    markRead: (...args: unknown[]) => mockMarkRead(...args),
    markAllRead: (...args: unknown[]) => mockMarkAllRead(...args),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', email: 'a@b.com', display_name: 'A', currency: 'VND', created_at: '', updated_at: '' },
  }),
}));

vi.mock('@/contexts/WorkspaceContext', () => ({
  useWorkspace: () => ({
    setUnreadCount: mockSetUnreadCount,
    workspaceRevision: 0,
  }),
}));

const SAMPLE_NOTIFS: Notification[] = [
  {
    id: 'n1',
    user_id: 'u1',
    type: 'threshold_alert',
    title: 'Vượt ngưỡng Ăn uống',
    message: 'Bạn đã chi vượt 100% hạn mức Ăn uống.',
    is_read: false,
    metadata: {
      category_id: 'cat-food',
      threshold: 100,
      remaining: -250000,
      forecast_days_left: 0,
    },
    created_at: '2026-12-20T09:00:00.000Z',
  },
  {
    id: 'n2',
    user_id: 'u1',
    type: 'threshold_alert',
    title: 'Chạm mốc 70% Di chuyển',
    message: 'Bạn đã chi 70% hạn mức.',
    is_read: true,
    metadata: { threshold: 70, remaining: 300000, forecast_days_left: 6 },
    created_at: '2026-12-19T09:00:00.000Z',
  },
];

describe('Notifications tier mapping and inbox UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockList.mockResolvedValue({
      data: SAMPLE_NOTIFS,
      total: 2,
      page: 1,
      limit: 50,
      totalPages: 1,
      unreadCount: 1,
    });
    mockMarkRead.mockResolvedValue({ ...SAMPLE_NOTIFS[0], is_read: true });
    mockMarkAllRead.mockResolvedValue({ updated: 1 });
  });

  it('maps 50/70/80/100/safe thresholds without pulse animations', () => {
    expect(getNotificationTier({ ...SAMPLE_NOTIFS[0], metadata: { threshold: 20 } }).level).toBe('safe');
    expect(getNotificationTier({ ...SAMPLE_NOTIFS[0], metadata: { threshold: 50 } }).level).toBe('caution');
    expect(getNotificationTier({ ...SAMPLE_NOTIFS[0], metadata: { threshold: 70 } }).level).toBe('warning');
    expect(getNotificationTier({ ...SAMPLE_NOTIFS[0], metadata: { threshold: 80 } }).level).toBe('severe');
    const exceeded = getNotificationTier({ ...SAMPLE_NOTIFS[0], metadata: { threshold: 100 } });
    expect(exceeded.level).toBe('exceeded');
    expect(exceeded.borderClass).not.toContain('pulse');
  });

  it('renders forecast tiles, contextual CTAs, and marks notifications as read', async () => {
    render(
      <ToastProvider>
        <MemoryRouter>
          <NotificationsPage />
        </MemoryRouter>
      </ToastProvider>,
    );

    expect(await screen.findByText('Vượt ngưỡng Ăn uống')).toBeInTheDocument();
    expect(screen.getByText('Vượt hạn mức')).toBeInTheDocument();
    expect(screen.getByText('6 ngày')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Xem giao dịch' }).length).toBe(2);

    fireEvent.click(screen.getByRole('button', { name: 'Đã đọc' }));
    await waitFor(() => {
      expect(mockMarkRead).toHaveBeenCalledWith('n1');
      expect(mockSetUnreadCount).toHaveBeenCalledWith(0);
    });
  });
});
