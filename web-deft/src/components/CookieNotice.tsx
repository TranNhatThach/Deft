import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { getCookieNoticeAck, setCookieNoticeAck } from '@/utils/storage';
import { Icon } from './Icon';

interface CookieNoticeProps {
  onOpenPrivacy: () => void;
  aboveBottomNav?: boolean;
  inline?: boolean;
}

export const CookieNotice: React.FC<CookieNoticeProps> = ({
  onOpenPrivacy,
  aboveBottomNav = true,
  inline = false,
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
      className={
        inline
          ? 'flex w-full items-center justify-between gap-3 border-t border-hairline pt-3.5'
          : `card-elevated fixed left-3 right-3 z-40 flex items-center justify-between gap-2.5 rounded-2xl border border-hairline bg-surface/95 px-3.5 py-2.5 shadow-lg backdrop-blur-md sm:left-auto sm:right-4 sm:max-w-[360px] ${
              aboveBottomNav
                ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:right-20 lg:bottom-4'
                : 'bottom-3 sm:bottom-4'
            }`
      }
    >
      <div className="flex min-w-0 items-start gap-2 text-[11px] text-ink-muted">
        <Icon name="shield" size={13} className="mt-0.5 shrink-0 text-ink-muted" forceLucide />
        <p className="leading-snug">
          Chỉ dùng bộ nhớ phiên thiết yếu — <span className="font-medium text-ink-secondary">không theo dõi.</span>{' '}
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="font-medium text-brand-text underline underline-offset-2 hover:opacity-80"
          >
            Bảo mật
          </button>
          {' · '}
          <Link
            to="/cookies"
            className="font-medium text-brand-text underline underline-offset-2 hover:opacity-80"
          >
            Cookie
          </Link>
        </p>
      </div>
      <button
        type="button"
        onClick={handleAck}
        className={
          inline
            ? 'inline-flex h-7 shrink-0 items-center rounded-lg border border-hairline bg-surface px-2.5 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink'
            : 'inline-flex h-7 shrink-0 items-center rounded-lg bg-brand px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-brand-hover'
        }
      >
        Đã hiểu
      </button>
    </div>
  );
};
