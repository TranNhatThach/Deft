import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { ThemeBackdrop } from '@/components/ThemeBackdrop';
import { ThemePreviewBar } from '@/components/ThemePreviewBar';
import { ThemeGallerySection } from '@/components/ThemeGallerySection';
import { Icon } from '@/components/Icon';

const CleanModeHarness = () => {
  const { setAdminCleanMode, setPackSelection } = useTheme();
  return (
    <div>
      <button type="button" onClick={() => setPackSelection('winter-frost')}>
        activate-winter
      </button>
      <button type="button" onClick={() => setAdminCleanMode(true)}>
        enable-clean
      </button>
      <button type="button" onClick={() => setAdminCleanMode(false)}>
        disable-clean
      </button>
      <ThemeBackdrop />
      <Icon name="utensils" size={16} />
    </div>
  );
};

describe('Live Theme Preview Sandbox & Admin Clean Mode', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = '';
    delete document.documentElement.dataset.themePack;
    delete document.documentElement.dataset.adminClean;
  });

  it('previews a theme without mutating localStorage and restores real theme on Cancel/Escape', () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <ThemeGallerySection />
          <ThemePreviewBar />
        </ToastProvider>
      </ThemeProvider>,
    );

    const initialPack = document.documentElement.dataset.themePack;
    const previewButtons = screen.getAllByRole('button', { name: /^Xem thử / });
    fireEvent.click(previewButtons[0]);

    expect(screen.getByText('Chưa lưu — bấm Áp dụng để giữ giao diện này')).toBeInTheDocument();
    expect(window.localStorage.getItem('deft.ui.theme_pack')).toBe(initialPack);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText('Chưa lưu — bấm Áp dụng để giữ giao diện này')).not.toBeInTheDocument();
    expect(document.documentElement.dataset.themePack).toBe(initialPack);
  });

  it('persists previewed theme only when Apply is clicked', () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <ThemeGallerySection />
          <ThemePreviewBar />
        </ToastProvider>
      </ThemeProvider>,
    );

    const previewButtons = screen.getAllByRole('button', { name: /^Xem thử / });
    fireEvent.click(previewButtons[0]);
    const previewedId = document.documentElement.dataset.themePack;

    const bar = screen.getByRole('status');
    fireEvent.click(within(bar).getByRole('button', { name: 'Áp dụng' }));
    expect(screen.queryByText('Chưa lưu — bấm Áp dụng để giữ giao diện này')).not.toBeInTheDocument();
    expect(window.localStorage.getItem('deft.ui.theme_pack')).toBe(previewedId);
  });

  it('isolates backdrop, forces clean surface, and disables decorations in Admin Clean Mode', () => {
    render(
      <ThemeProvider>
        <CleanModeHarness />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'activate-winter' }));
    expect(screen.getByTestId('theme-backdrop')).toBeInTheDocument();
    expect(document.documentElement.dataset.surfaceStyle).toBe('glass');

    fireEvent.click(screen.getByRole('button', { name: 'enable-clean' }));
    expect(screen.queryByTestId('theme-backdrop')).not.toBeInTheDocument();
    expect(document.documentElement.dataset.adminClean).toBe('on');
    expect(document.documentElement.dataset.surfaceStyle).toBe('clean');
    expect(document.documentElement.dataset.iconPack).toBe('lucide');

    fireEvent.click(screen.getByRole('button', { name: 'disable-clean' }));
    expect(screen.getByTestId('theme-backdrop')).toBeInTheDocument();
    expect(document.documentElement.dataset.adminClean).toBe('off');
    expect(document.documentElement.dataset.surfaceStyle).toBe('glass');
  });

  it('supports System appearance mode and independent layer overrides with Reset to Theme Default', () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <ThemeBackdrop />
          <ThemeGallerySection />
        </ToastProvider>
      </ThemeProvider>,
    );

    // Switch Appearance Mode to System
    fireEvent.click(screen.getByRole('button', { name: 'Hệ thống' }));
    expect(window.localStorage.getItem('deft.ui.theme')).toBe('system');

    // Override Icon Pack, Font, and Wallpaper independently on default Soft Blue theme
    fireEvent.change(screen.getByLabelText('Bộ Icon'), { target: { value: 'cute-svg' } });
    fireEvent.change(screen.getByLabelText('Font chữ'), { target: { value: 'nunito' } });
    fireEvent.change(screen.getByLabelText('Hình nền'), { target: { value: 'autumn-study' } });

    expect(document.documentElement.dataset.iconPack).toBe('cute-svg');
    expect(document.documentElement.dataset.fontPreset).toBe('nunito');
    expect(screen.getByTestId('theme-backdrop')).toHaveAttribute('data-backdrop-key', 'autumn-study');

    // Reset back to theme defaults
    fireEvent.click(screen.getByRole('button', { name: 'Đặt lại theo Theme gốc' }));
    expect(document.documentElement.dataset.iconPack).toBe('lucide');
    expect(document.documentElement.dataset.fontPreset).toBe('inter');
    expect(window.localStorage.getItem('deft.ui.theme_overrides_v1')).toBeNull();
  });

  it('supports Semantic Icon keys, duotone-soft 3rd Icon Pack, and wallpaper onError fallback', () => {
    const { container } = render(
      <ThemeProvider>
        <ToastProvider>
          <ThemeBackdrop />
          <ThemeGallerySection />
          <Icon name="navigation.budgets" size={16} />
        </ToastProvider>
      </ThemeProvider>,
    );

    // Override to duotone-soft icon pack and verify semantic icon renders tinted fill
    fireEvent.change(screen.getByLabelText('Bộ Icon'), { target: { value: 'duotone-soft' } });
    expect(document.documentElement.dataset.iconPack).toBe('duotone-soft');
    expect(container.querySelector('svg[fill="currentColor"]')).toBeTruthy();

    // Activate wallpaper override and trigger image error -> falls back cleanly
    fireEvent.change(screen.getByLabelText('Hình nền'), { target: { value: 'winter-frost' } });
    const img = screen.getByTestId('theme-backdrop').querySelector('img');
    expect(img).toBeTruthy();
    if (img) fireEvent.error(img);
    expect(screen.getByTestId('theme-backdrop')).toHaveAttribute('data-backdrop-fallback', 'true');
  });
});
