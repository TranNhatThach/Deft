import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import { FeedbackModal } from '@/components/FeedbackModal';

const mockCreate = vi.fn();
const mockListMine = vi.fn();

vi.mock('@/api/services', () => ({
  feedbackApi: {
    create: (...args: unknown[]) => mockCreate(...args),
    listMine: (...args: unknown[]) => mockListMine(...args),
  },
}));

function renderModal(onClose = vi.fn(), currentPath = '/transactions') {
  return render(
    <ToastProvider>
      <FeedbackModal open currentPath={currentPath} onClose={onClose} />
    </ToastProvider>,
  );
}

describe('FeedbackModal', () => {
  beforeEach(() => {
    mockCreate.mockReset();
    mockListMine.mockReset();
  });

  it('submits categorized feedback with current pathname and closes cleanly (happy path)', async () => {
    const onClose = vi.fn();
    mockCreate.mockResolvedValueOnce({
      notified: true,
      feedback: {
        id: 'fb-1',
        user_id: 'u-1',
        category: 'ux',
        message: 'Nút thêm giao dịch hơi nhỏ trên điện thoại',
        page_path: '/budgets',
        app_platform: 'web',
        status: 'open',
        created_at: '2026-12-25T10:00:00.000Z',
        updated_at: '2026-12-25T10:00:00.000Z',
      },
    });

    renderModal(onClose, '/budgets');
    fireEvent.click(screen.getByRole('button', { name: 'Giao diện / UX' }));
    fireEvent.change(screen.getByLabelText('Nội dung chi tiết'), {
      target: { value: '  Nút thêm giao dịch hơi nhỏ trên điện thoại  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi góp ý' }));

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith({
        category: 'ux',
        message: 'Nút thêm giao dịch hơi nhỏ trên điện thoại',
        page_path: '/budgets',
        app_platform: 'web',
      });
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('blocks short/blank messages client-side without calling API (boundary)', async () => {
    renderModal();
    fireEvent.change(screen.getByLabelText('Nội dung chi tiết'), {
      target: { value: '  hi ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi góp ý' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/ít nhất 5 ký tự/i);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('surfaces API failure error cleanly and keeps modal open (fault injection)', async () => {
    const onClose = vi.fn();
    mockCreate.mockRejectedValueOnce(new Error('Quá nhiều yêu cầu'));

    renderModal(onClose);
    fireEvent.change(screen.getByLabelText('Nội dung chi tiết'), {
      target: { value: 'Lỗi khi xóa giao dịch cũ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi góp ý' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Quá nhiều yêu cầu');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('loads user feedback history with status badge on the "Đã gửi" tab', async () => {
    mockListMine.mockResolvedValueOnce({
      data: [
        {
          id: 'fb-2',
          user_id: 'u-1',
          category: 'bug',
          message: 'Biểu đồ tuần bị cắt nhãn',
          page_path: '/analytics',
          app_platform: 'web',
          status: 'resolved',
          created_at: '2026-12-25T10:00:00.000Z',
          updated_at: '2026-12-25T12:00:00.000Z',
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });

    renderModal();
    fireEvent.click(screen.getByRole('tab', { name: 'Đã gửi' }));

    expect(await screen.findByText('Biểu đồ tuần bị cắt nhãn')).toBeInTheDocument();
    expect(screen.getByText('Đã xử lý')).toBeInTheDocument();
  });
});
