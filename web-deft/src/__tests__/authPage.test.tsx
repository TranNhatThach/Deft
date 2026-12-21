import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AuthPage } from '@/pages/AuthPage';

const mockRegister = vi.fn();
const mockLogin = vi.fn();

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    initializing: false,
    login: mockLogin,
    register: mockRegister,
    logout: vi.fn(),
    refreshUser: vi.fn(),
    setUser: vi.fn(),
    deleteAccount: vi.fn(),
  }),
}));

function renderAuth(mode: 'login' | 'register') {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter>
          <AuthPage mode={mode} />
        </MemoryRouter>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('AuthPage', () => {
  it('blocks registration when Terms & Privacy consent checkbox is unchecked', async () => {
    renderAuth('register');

    expect(screen.queryByText(/Bảo mật cấp ngân hàng/i)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Tên hiển thị'), { target: { value: 'Minh Nguyen' } });
    fireEvent.change(screen.getByLabelText('Địa chỉ email'), { target: { value: 'minh@example.com' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'Strong1!Pass' } });

    fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Điều khoản sử dụng/i);
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('opens Privacy Policy legal modal and submits once consent is checked', async () => {
    mockRegister.mockResolvedValueOnce(undefined);
    renderAuth('register');

    fireEvent.click(screen.getByRole('button', { name: 'Chính sách bảo mật' }));
    expect(screen.getByRole('dialog')).toHaveTextContent(/Nghị định 13\/2023\/NĐ-CP/i);
    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));

    fireEvent.change(screen.getByLabelText('Tên hiển thị'), { target: { value: 'Minh Nguyen' } });
    fireEvent.change(screen.getByLabelText('Địa chỉ email'), { target: { value: 'minh@example.com' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'Strong1!Pass' } });
    fireEvent.click(screen.getByLabelText(/Tôi đồng ý với/i));
    fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        display_name: 'Minh Nguyen',
        email: 'minh@example.com',
        password: 'Strong1!Pass',
        accepted_terms: true,
      });
    });
  });

  it('shows accessible labels on login form', () => {
    renderAuth('login');
    expect(screen.getByLabelText('Địa chỉ email')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText('Mật khẩu')).toHaveAttribute('autocomplete', 'current-password');
    expect(screen.getByRole('button', { name: 'Hiện mật khẩu' })).toBeInTheDocument();
  });
});
