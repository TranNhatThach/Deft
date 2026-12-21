import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AuthPage } from '@/pages/AuthPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { BottomSheet, BudgetProgressBar, Button, Input, TransactionItem } from '@/components/ui';

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    initializing: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
    setUser: vi.fn(),
    deleteAccount: vi.fn(),
  }),
}));

vi.mock('@/contexts/WorkspaceContext', () => ({
  useWorkspace: () => ({
    periods: [],
    currentPeriod: null,
    selectedPeriodId: null,
    setSelectedPeriodId: vi.fn(),
    loadingWorkspace: false,
    workspaceRevision: 0,
    bumpRevision: vi.fn(),
    refreshWorkspace: vi.fn(),
    openDrawer: vi.fn(),
  }),
}));

vi.mock('@/api/services', () => ({
  budgetPeriodsApi: {
    getSummary: vi.fn(),
    getWeeklyAnalytics: vi.fn(),
  },
  transactionsApi: {
    list: vi.fn(),
  },
}));

describe('Redesigned UI Design System & Core Flows', () => {
  it('AuthPage removes stock-photo img and shows field-level inline validation states', () => {
    const { container } = render(
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter>
            <AuthPage mode="login" />
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>,
    );

    expect(container.querySelector('img')).toBeNull();

    const emailInput = screen.getByLabelText('Địa chỉ email');
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.blur(emailInput);
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Vui lòng nhập địa chỉ email hợp lệ.')).toBeInTheDocument();

    fireEvent.change(emailInput, { target: { value: 'student@deft.app' } });
    fireEvent.blur(emailInput);
    expect(emailInput).not.toHaveAttribute('aria-invalid');
    expect(screen.getByText('Định dạng email hợp lệ')).toBeInTheDocument();
  });

  it('UI primitives render accessible states for Input, Button, BottomSheet, BudgetProgressBar, TransactionItem', () => {
    const onClose = vi.fn();
    const onEdit = vi.fn();

    render(
      <div>
        <Input id="demo-input" label="Số tiền" error="Giá trị không hợp lệ" />
        <Button loading>Đang lưu</Button>
        <BudgetProgressBar percent={75} showBadge />
        <TransactionItem
          currency="VND"
          transaction={{
            id: 't1',
            user_id: 'u1',
            category_id: 'c1',
            amount: 55000,
            type: 'expense',
            note: 'Cơm trưa sinh viên',
            transaction_date: '2026-12-20',
            created_at: '2026-12-20',
            updated_at: '2026-12-20',
            category: {
              id: 'c1',
              user_id: 'u1',
              name: 'Ăn uống',
              icon: 'utensils',
              type: 'expense',
              created_at: '2026-12-01',
              updated_at: '2026-12-01',
            },
          }}
          onEdit={onEdit}
        />
        <BottomSheet open title="Ghi giao dịch mới" onClose={onClose}>
          <p>Sheet content</p>
        </BottomSheet>
      </div>,
    );

    expect(screen.getByLabelText('Số tiền')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Đang lưu' })).toBeDisabled();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '75');
    expect(screen.getByText('Cơm trưa sinh viên')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Cơm trưa sinh viên'));
    expect(onEdit).toHaveBeenCalledTimes(1);

    expect(screen.getByRole('dialog')).toHaveTextContent('Ghi giao dịch mới');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('AnalyticsPage renders empty state with create period CTA when no period exists', () => {
    render(
      <ToastProvider>
        <MemoryRouter>
          <AnalyticsPage />
        </MemoryRouter>
      </ToastProvider>,
    );

    expect(screen.getByText('Chưa có dữ liệu phân tích')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tạo kỳ ngân sách mới/i })).toBeInTheDocument();
  });
});
