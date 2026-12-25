import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WrappedModal } from '@/components/wrapped/WrappedModal';
import { ToastProvider } from '@/contexts/ToastContext';

const getWrappedMock = vi.fn();

vi.mock('@/api/services', () => ({
  budgetPeriodsApi: {
    getWrapped: (...args: any[]) => getWrappedMock(...args),
  },
}));

const sampleWrapped = {
  period: {
    id: 'per-1',
    start_date: '2026-12-01',
    end_date: '2026-12-31',
    status: 'open',
    total_limit: 5000000,
  },
  currency: 'VND',
  metrics: {
    total_spent: 2400000,
    total_income: 6000000,
    net_saved: 3600000,
    percent_used: 48,
    kept_budget_percent: 52,
    transaction_count: 14,
    streak_days: 7,
    no_spend_days: 5,
    weekend_vs_weekday_ratio: 1.6,
    peak_spend_day: { date: '2026-12-12', amount: 450000 },
  },
  top_categories: [
    { category_id: 'c1', name: 'Ăn uống', icon: 'utensils', amount: 1200000, share_percent: 50 },
  ],
  top_goal: { name: 'Laptop', saved_amount: 8500000, target_amount: 10000000, progress_percent: 85 },
  rank: 'S' as const,
  copy: {
    persona_title: 'Chiến Thần Giữ Ví',
    persona_tagline: 'Giữ nhịp 7 ngày liền tay!',
    comfort_note: 'Bạn đang làm tốt hơn mình nghĩ rất nhiều — tự thưởng một lời khen nhé!',
    fun_insight: 'Cuối tuần bạn tiêu 1.6× ngày thường.',
    next_challenge: 'Thêm 2 ngày No-Spend tuần tới nhé!',
    tone: 'encouraging' as const,
    source: 'rule' as const,
  },
  recommended_variant: 'festival-pass' as const,
};

describe('WrappedModal (5-slide Story Viewer)', () => {
  beforeEach(() => {
    getWrappedMock.mockReset();
    getWrappedMock.mockResolvedValue(sampleWrapped);
  });

  it('loads wrapped metrics, navigates 5 slides, cycles templates, and shows comforting note', async () => {
    const onClose = vi.fn();
    render(
      <ToastProvider>
        <WrappedModal open periodId="per-1" onClose={onClose} />
      </ToastProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('14')).toBeInTheDocument();
    });
    expect(screen.getByText('RANK S')).toBeInTheDocument();

    // Switch poster style to Blind-Box
    fireEvent.click(screen.getByRole('button', { name: 'Blind-Box' }));

    // Navigate forward via ArrowRight to Slide 4 (Persona & Comfort Note)
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('Chiến Thần Giữ Ví')).toBeInTheDocument();
    expect(screen.getByText(/Bạn đang làm tốt hơn mình nghĩ/)).toBeInTheDocument();

    // Slide 5: privacy mask toggle & PNG button
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByLabelText('Ẩn số tiền thật khi tải ảnh share')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tải ảnh Story PNG/ })).toBeInTheDocument();

    // Escape closes cleanly
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('surfaces error banner and retry button on API failure', async () => {
    getWrappedMock.mockRejectedValueOnce(new Error('Network down'));
    render(
      <ToastProvider>
        <WrappedModal open periodId="per-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => {
      expect(screen.getByText('14')).toBeInTheDocument();
    });
  });
});
