import React, { useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { useFocusTrap } from '@/hooks/useFocusTrap';

interface DialogProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  closeDisabled?: boolean;
  maxWidthClass?: string;
  mobileBottomSheet?: boolean;
  titleId?: string;
  children: React.ReactNode;
}

export const Dialog: React.FC<DialogProps> = ({
  open,
  title,
  description,
  onClose,
  closeDisabled = false,
  maxWidthClass = 'max-w-md',
  mobileBottomSheet = true,
  titleId = 'deft-dialog-title',
  children,
}) => {
  const panelRef = useFocusTrap<HTMLDivElement>(open);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !closeDisabled) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, closeDisabled, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-slate-950/50 backdrop-blur-[2px] ${
        mobileBottomSheet ? 'items-end p-0 sm:items-center sm:p-4' : 'items-center p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={() => {
        if (!closeDisabled) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={`w-full ${maxWidthClass} max-h-[90dvh] overflow-y-auto border border-hairline bg-surface p-5 shadow-2xl ${
          mobileBottomSheet
            ? 'sheet-elevated animate-[deftSlideUp_180ms_ease-out] rounded-t-2xl pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:animate-[deftFadeIn_140ms_ease-out] sm:rounded-2xl sm:pb-5'
            : 'animate-[deftFadeIn_140ms_ease-out] rounded-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {mobileBottomSheet && (
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-hairline sm:hidden" aria-hidden="true" />
        )}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-ink">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">{description}</p>
            )}
          </div>
          <button
            type="button"
            disabled={closeDisabled}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-subtle hover:text-ink disabled:opacity-40"
          >
            <Icon name="x" size={16} />
          </button>
        </div>

        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
};
