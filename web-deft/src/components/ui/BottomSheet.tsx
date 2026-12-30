import React, { useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { useFocusTrap } from '@/hooks/useFocusTrap';

interface BottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  titleId?: string;
  children: React.ReactNode;
}

/**
 * Mobile-first Bottom Sheet (< md) that adapts into a crisp right-side Peek Drawer on desktop (md+).
 */
export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  title,
  subtitle,
  onClose,
  titleId = 'bottom-sheet-title',
  children,
}) => {
  const panelRef = useFocusTrap<HTMLElement>(open);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-stretch md:justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside ref={panelRef} className="sheet-elevated relative z-10 flex max-h-[92dvh] w-full animate-[deftSlideUp_200ms_ease-out] flex-col rounded-t-2xl border-t border-hairline bg-surface md:h-full md:max-h-none md:max-w-[460px] md:animate-[deftSlideInRight_180ms_ease-out] md:rounded-none md:border-l md:border-t-0 md:shadow-2xl">
        {/* Mobile drag handle indicator */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-hairline" />
        </div>

        <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-3.5">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-ink">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng chi tiết"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <Icon name="x" size={16} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
      </aside>
    </div>
  );
};
