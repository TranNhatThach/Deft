import React, { useState } from 'react';
import { getCookieNoticeAck, setCookieNoticeAck } from '@/utils/storage';
import { Icon } from './Icon';

interface CookieNoticeProps {
  onOpenPrivacy: () => void;
  aboveBottomNav?: boolean;
}

export const CookieNotice: React.FC<CookieNoticeProps> = ({
  onOpenPrivacy,
  aboveBottomNav = true,
}) => {
  const [dismissed, setDismissed] = useState<boolean>(() => getCookieNoticeAck());

  if (dismissed) return null;

  const handleAck = () => {
    setCookieNoticeAck();
    setDismissed(true);
  };

  return (
    <div
      role="region"
      aria-label="Thông báo bộ nhớ phiên"
      className={`card-elevated fixed left-3 right-3 z-40 flex items-center justify-between gap-2.5 rounded-2xl border border-hairline bg-surface/95 px-3.5 py-2.5 shadow-lg backdrop-blur-md sm:left-auto sm:right-4 sm:max-w-[360px] ${
        aboveBottomNav
          ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:right-20 lg:bottom-4'
          : 'bottom-3 sm:bottom-4'
      }`}
    >
      <div className="flex min-w-0 items-start gap-2 text-[11px] text-ink-secondary">
        <Icon name="shield" size={14} className="mt-0.5 shrink-0 text-brand-text" />
        <p className="leading-snug">
          Chỉ dùng bộ nhớ phiên thiết yếu — <strong className="font-semibold text-ink">không theo dõi.</strong>{' '}
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="font-semibold text-brand-text underline underline-offset-2 hover:opacity-80"
          >
            Xem chính sách bảo mật
          </button>
        </p>
      </div>
      <button
        type="button"
        onClick={handleAck}
        className="inline-flex h-7 shrink-0 items-center rounded-lg bg-brand px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-brand-hover"
      >
        Đã hiểu
      </button>
    </div>
  );
};
