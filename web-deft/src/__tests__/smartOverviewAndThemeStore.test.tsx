import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Category } from '@shared/types';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { BudgetProgressBar } from '@/components/ui';
import { SmartQuickAddBar } from '@/components/SmartQuickAddBar';
import { ThemePreviewBar } from '@/components/ThemePreviewBar';
import { ThemeStorySpotlight } from '@/components/theme/ThemeStorySpotlight';
import { ThemeStorePage } from '@/pages/ThemeStorePage';
import { SettingsPage } from '@/pages/SettingsPage';

const mockCreateTxn = vi.fn();
const mockBumpRevision = vi.fn();
const mockRefreshUnreadCount = vi.fn();
const mockOpenDrawer = vi.fn();

vi.mock('@/api/services', () => ({
  transactionsApi: {
    create: (...args: unknown[]) => mockCreateTxn(...args),
  },
  themesApi: {
    listPublic: vi.fn().mockResolvedValue({ data: [] }),
  },
  authApi: {
    changePassword: vi.fn(),
  },
  usersApi: {
    updateMe: vi.fn(),
    exportData: vi.fn(),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'u1',
      email: 'student@deft.app',
      display_name: 'Minh Anh',
      currency: 'VND',
      notifications_enabled: true,
      created_at: '',
      updated_at: '',
    },
    setUser: vi.fn(),
    logout: vi.fn(),
    deleteAccount: vi.fn(),
  }),
}));

vi.mock('@/contexts/WorkspaceContext', () => ({
  useWorkspace: () => ({
    bumpRevision: mockBumpRevision,
    refreshUnreadCount: mockRefreshUnreadCount,
    openDrawer: mockOpenDrawer,
    openLegalDoc: vi.fn(),
  }),
}));

const CATEGORIES: Category[] = [
  {
    id: 'cat-food',
    user_id: 'u1',
    name: 'Ăn uống',
    icon: 'utensils',
    type: 'expense',
    created_at: '',
    updated_at: '',
  },
  {
    id: 'cat-move',
    user_id: 'u1',
    name: 'Di chuyển',
    icon: 'car',
    type: 'expense',
    created_at: '',
    updated_at: '',
  },
  {
    id: 'cat-salary',
    user_id: 'u1',
    name: 'Lương',
    icon: 'wallet',
    type: 'income',
    created_at: '',
    updated_at: '',
  },
];

describe('Step 1 Smart Design & Theme Store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    document.documentElement.className = '';
    delete document.documentElement.dataset.themePack;
  });

  it('BudgetProgressBar renders clamped pace marker and omits it when undefined', () => {
    const { rerender } = render(<BudgetProgressBar percent={60} />);
    expect(screen.queryByTestId('budget-pace-marker')).not.toBeInTheDocument();

    rerender(<BudgetProgressBar percent={60} pacePercent={48} />);
    expect(screen.getByTestId('budget-pace-marker')).toHaveStyle({ left: '48%' });

    rerender(<BudgetProgressBar percent={60} pacePercent={-10} />);
    expect(screen.getByTestId('budget-pace-marker')).toHaveStyle({ left: '0%' });

    rerender(<BudgetProgressBar percent={60} pacePercent={150} />);
    expect(screen.getByTestId('budget-pace-marker')).toHaveStyle({ left: '100%' });
  });

  it('SmartQuickAddBar supports interactive 1-tap type, category, and date overrides before submit', async () => {
    mockCreateTxn.mockResolvedValueOnce({ id: 'tx-99', formatted_amount: '45.000 đ' });

    render(
      <ToastProvider>
        <SmartQuickAddBar categories={CATEGORIES} />
      </ToastProvider>,
    );

    const input = screen.getByLabelText('Ô ghi nhanh giao dịch thông minh');
    fireEvent.focus(input);
    expect(screen.getByLabelText('Gợi ý nhập nhanh')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'cf 45k' } });
    expect(screen.getByText('Chi tiêu')).toBeInTheDocument();
    expect(screen.getByText('Hôm nay')).toBeInTheDocument();

    // Missing amount boundary check
    fireEvent.change(input, { target: { value: 'uống trà sữa' } });
    expect(screen.getByText('Thiếu số tiền')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ghi ngay/i })).toBeDisabled();

    // Valid input with category + date override
    fireEvent.change(input, { target: { value: 'cf 45k' } });
    fireEvent.change(screen.getByLabelText('Chọn danh mục nhanh'), {
      target: { value: 'cat-move' },
    });
    fireEvent.click(screen.getByLabelText('Đổi ngày giao dịch nhanh'));
    expect(screen.getByText('Hôm qua')).toBeInTheDocument();

    // Toggle type to income and back to expense (verifying interactive pill)
    fireEvent.click(screen.getByLabelText('Đổi loại giao dịch'));
    expect(screen.getByText('Thu nhập')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Đổi loại giao dịch'));
    expect(screen.getByText('Chi tiêu')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ghi ngay/i }));
    await waitFor(() => {
      expect(mockCreateTxn).toHaveBeenCalledTimes(1);
    });
    expect(mockCreateTxn.mock.calls[0][0]).toMatchObject({
      type: 'expense',
      amount: 45000,
    });
    expect(mockBumpRevision).toHaveBeenCalledTimes(1);
  });

  it('ThemeStorySpotlight opens vertical Story modal, navigates stories, previews safely, and closes on Escape', () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter>
            <ThemeStorySpotlight />
            <ThemePreviewBar />
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>,
    );

    const initialPack = document.documentElement.dataset.themePack;
    fireEvent.click(screen.getByRole('button', { name: /Xem Story giao diện Cute Pastel/i }));

    const dialog = screen.getByRole('dialog', { name: 'Xem nhanh giao diện dạng Story' });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/Cute Pastel/i)).toBeInTheDocument();

    // Navigate forward to next story
    const nextButtons = within(dialog).getAllByRole('button', { name: 'Story tiếp theo' });
    fireEvent.click(nextButtons[0]);
    expect(within(dialog).getByText(/Mùa Đông|Winter Frost/i)).toBeInTheDocument();

    // Navigate back
    const prevButtons = within(dialog).getAllByRole('button', { name: 'Story trước' });
    fireEvent.click(prevButtons[0]);
    expect(within(dialog).getByText(/Cute Pastel/i)).toBeInTheDocument();

    // Try full-app preview without mutating persisted theme pack
    fireEvent.click(within(dialog).getByRole('button', { name: /Dùng thử toàn app/i }));
    expect(screen.queryByRole('dialog', { name: 'Xem nhanh giao diện dạng Story' })).not.toBeInTheDocument();
    expect(screen.getByText('Chưa lưu — bấm Áp dụng để giữ giao diện này')).toBeInTheDocument();
    expect(window.localStorage.getItem('deft.ui.theme_pack')).toBe(initialPack);

    // Escape cancels preview bar
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText('Chưa lưu — bấm Áp dụng để giữ giao diện này')).not.toBeInTheDocument();
  });

  it('ThemeStorePage filters by tier, previews packs, and switches Customize/Studio tabs', () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter initialEntries={['/themes']}>
            <ThemeStorePage />
            <ThemePreviewBar />
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>,
    );

    expect(screen.getByText(/Giai đoạn Beta mở rộng/i)).toBeInTheDocument();

    // Filter to Free tier
    fireEvent.click(screen.getByRole('button', { name: 'Miễn phí' }));
    expect(screen.getByRole('button', { name: /Dùng thử Campus Mint/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Dùng thử Cute Pastel/i })).not.toBeInTheDocument();

    // Filter to DEFT Plus tier
    fireEvent.click(screen.getByRole('button', { name: 'DEFT Plus' }));
    expect(screen.getByRole('button', { name: /Dùng thử Mùa Đông/i })).toBeInTheDocument();

    // Preview pack from store
    fireEvent.click(screen.getByRole('button', { name: /Dùng thử Mùa Đông/i }));
    expect(screen.getByText('Chưa lưu — bấm Áp dụng để giữ giao diện này')).toBeInTheDocument();

    // Switch to Customize tab
    fireEvent.click(screen.getByRole('tab', { name: /Tinh chỉnh giao diện/i }));
    expect(screen.getByLabelText('Bộ Icon')).toBeInTheDocument();

    // Switch to Studio AI tab
    fireEvent.click(screen.getByRole('tab', { name: /Studio AI & Tự tạo/i }));
    expect(screen.getByRole('tab', { name: /Tạo nhanh Full-Skin/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Nhập JSON từ AI/i })).toBeInTheDocument();
  });

  it('SettingsPage shows streamlined theme card linking to /themes without bloated AI Studio', () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter initialEntries={['/settings']}>
            <Routes>
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/themes" element={<div>Theme Store Destination</div>} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>,
    );

    expect(screen.getByText('Hiển thị & Giao diện')).toBeInTheDocument();
    expect(screen.queryByText(/Studio tùy biến Full-Skin/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cửa hàng Giao diện/i }));
    expect(screen.getByText('Theme Store Destination')).toBeInTheDocument();
  });
});
