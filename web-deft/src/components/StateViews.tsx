import React from 'react';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import { MascotIllustration } from './theme/ThemeMascots';
import { Icon } from './Icon';
import { Button } from './ui/Button';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'folder-open',
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}) => {
  const themeCtx = useOptionalTheme();
  const emptyMascot =
    themeCtx?.decorationsEnabled !== false
      ? (themeCtx?.activePack.skin.emptyArt ?? 'none')
      : 'none';

  return (
    <div className="card-elevated flex flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-surface px-6 py-12 text-center">
      {emptyMascot !== 'none' ? (
        <div className="mb-3">
          <MascotIllustration mascot={emptyMascot} size={84} />
        </div>
      ) : (
        <div className="skin-icon-box mb-4 flex h-12 w-12 items-center justify-center border border-brand-border/70 bg-brand-soft text-brand-text">
          <Icon name={icon} size={22} />
        </div>
      )}
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-secondary">{description}</p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <Button variant="primary" size="md" leftIcon="plus" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
          {secondaryLabel && onSecondary && (
            <Button variant="secondary" size="md" onClick={onSecondary}>
              {secondaryLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  message,
  onRetry,
  retryLabel = 'Thử lại',
}) => (
  <div
    role="alert"
    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-exceeded/25 bg-exceeded/5 px-4 py-3.5 text-sm text-ink dark:bg-exceeded/10"
  >
    <div className="flex min-w-0 items-start gap-2.5">
      <Icon name="alert-circle" size={16} className="mt-0.5 shrink-0 text-exceeded" />
      <span className="text-xs leading-relaxed text-ink-secondary">{message}</span>
    </div>
    {onRetry && (
      <Button variant="secondary" size="sm" leftIcon="refresh-cw" onClick={onRetry}>
        {retryLabel}
      </Button>
    )}
  </div>
);
