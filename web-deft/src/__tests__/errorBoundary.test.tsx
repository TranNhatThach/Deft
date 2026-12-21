import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '@/components/ErrorBoundary';

function Boom(): never {
  throw new Error('Render exploded');
}

describe('ErrorBoundary', () => {
  it('catches render errors and displays accessible Vietnamese recovery UI', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Đã xảy ra lỗi giao diện')).toBeInTheDocument();
    expect(screen.getByText('Render exploded')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tải lại trang/i })).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
