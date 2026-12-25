import React, { useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { Icon } from './Icon';
import { Badge, Button } from './ui';

/**
 * Floating Sandbox Preview Bar rendered ONLY when previewing a Theme Pack.
 * Lets users inspect Light/Dark and navigate the whole app before committing Apply.
 */
export const ThemePreviewBar: React.FC = () => {
  const {
    isPreviewing,
    previewPack,
    previewMode,
    theme,
    setPreviewMode,
    applyPreview,
    cancelPreview,
  } = useTheme();
  const { showToast } = useToast();

  useEffect(() => {
    if (!isPreviewing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelPreview();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPreviewing, cancelPreview]);

  if (!isPreviewing || !previewPack) return null;

  const effectiveMode = previewMode ?? theme;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-brand-border bg-surface px-4 py-2.5 shadow-xl lg:bottom-5"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
          <Icon name="eye" size={15} forceLucide />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-xs font-bold text-ink">{previewPack.name}</span>
            <Badge tone="warning">Xem thử</Badge>
          </div>
          <p className="text-[10px] text-ink-muted">Chưa lưu — bấm Áp dụng để giữ giao diện này</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPreviewMode(effectiveMode === 'dark' ? 'light' : 'dark')}
          aria-label="Đổi chế độ Sáng/Tối khi xem thử"
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-hairline bg-subtle text-ink-secondary transition-colors hover:text-ink"
        >
          <Icon name={effectiveMode === 'dark' ? 'sun' : 'moon'} size={14} forceLucide />
        </button>
        <Button variant="secondary" size="sm" onClick={cancelPreview}>
          Hủy
        </Button>
        <Button
          variant="primary"
          size="sm"
          leftIcon="check"
          onClick={() => {
            const name = previewPack.name;
            applyPreview();
            showToast({
              variant: 'success',
              title: 'Đã áp dụng giao diện mới',
              description: `Đang dùng "${name}".`,
            });
          }}
        >
          Áp dụng
        </Button>
      </div>
    </div>
  );
};
