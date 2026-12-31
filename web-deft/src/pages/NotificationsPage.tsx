import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Notification } from '@shared/types';
import { notificationsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { getNotificationTier } from '@/utils/analytics';
import { extractApiError, formatCurrency, formatDate } from '@/utils/format';
import { Icon } from '@/components/Icon';
import { TableSkeleton } from '@/components/Skeleton';
import { EmptyState, ErrorBanner } from '@/components/StateViews';
import { Button } from '@/components/ui';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const { setUnreadCount, workspaceRevision } = useWorkspace();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const currency = user?.currency ?? 'VND';

  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [items, setItems] = useState<Notification[]>([]);
  const [unreadTotal, setUnreadTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [markingAll, setMarkingAll] = useState<boolean>(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await notificationsApi.list({
        is_read: filter === 'unread' ? false : undefined,
        page: 1,
        limit: 50,
      });
      setItems(res.data);
      const count = typeof res.unreadCount === 'number' ? res.unreadCount : 0;
      setUnreadTotal(count);
      setUnreadCount(count);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải hộp thư cảnh báo.'));
    } finally {
      setLoading(false);
    }
  }, [filter, setUnreadCount]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications, workspaceRevision]);

  const handleMarkRead = async (notif: Notification) => {
    if (notif.is_read) return;
    try {
      await notificationsApi.markRead(notif.id);
      setItems((prev) =>
        prev
          .map((item) => (item.id === notif.id ? { ...item, is_read: true } : item))
          .filter((item) => (filter === 'unread' ? !item.is_read : true)),
      );
      const nextCount = Math.max(0, unreadTotal - 1);
      setUnreadTotal(nextCount);
      setUnreadCount(nextCount);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể cập nhật trạng thái',
        description: extractApiError(err),
      });
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadTotal === 0) return;
    setMarkingAll(true);
    try {
      await notificationsApi.markAllRead();
      showToast({ variant: 'success', title: 'Đã đánh dấu tất cả là đã đọc' });
      setUnreadTotal(0);
      setUnreadCount(0);
      setItems((prev) =>
        filter === 'unread' ? [] : prev.map((item) => ({ ...item, is_read: true })),
      );
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể đánh dấu tất cả',
        description: extractApiError(err),
      });
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-ink">Hộp thư cảnh báo</h2>
          <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
            {unreadTotal > 0 ? `${unreadTotal} thông báo chưa đọc` : 'Đã đọc tất cả thông báo'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Lọc thông báo"
            className="inline-flex rounded-xl border border-hairline bg-subtle p-1"
          >
            {(
              [
                { value: 'all', label: 'Tất cả' },
                { value: 'unread', label: 'Chưa đọc' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={filter === opt.value}
                onClick={() => setFilter(opt.value)}
                className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors ${
                  filter === opt.value
                    ? 'bg-surface font-semibold text-brand-text shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Button
            variant="secondary"
            size="sm"
            leftIcon="check-check"
            loading={markingAll}
            disabled={unreadTotal === 0}
            onClick={() => void handleMarkAllRead()}
          >
            Đánh dấu tất cả đã đọc
          </Button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void loadNotifications()} />}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : items.length === 0 && !error ? (
        <EmptyState
          icon="inbox"
          title={filter === 'unread' ? 'Không có thông báo chưa đọc' : 'Hộp thư trống'}
          description="Khi chi tiêu chạm ngưỡng 50%, 70%, 80% hoặc 100%, cảnh báo kèm dự báo tiêu hao sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="space-y-3">
          {items.map((notif) => {
            const tier = getNotificationTier(notif);
            const remaining =
              typeof notif.metadata?.remaining === 'number'
                ? notif.metadata.remaining
                : undefined;
            const daysLeft =
              typeof notif.metadata?.forecast_days_left === 'number'
                ? notif.metadata.forecast_days_left
                : undefined;
            const categoryId =
              typeof notif.metadata?.category_id === 'string'
                ? notif.metadata.category_id
                : undefined;
            const iconName =
              notif.type === 'period_reminder'
                ? 'calendar-range'
                : tier.level === 'safe'
                  ? 'bell'
                  : 'alert-triangle';

            return (
              <article
                key={notif.id}
                data-tier={tier.level}
                className={`card-elevated rounded-2xl border border-hairline border-l-[3px] ${tier.borderClass} p-3.5 transition-colors sm:p-5 ${
                  notif.is_read ? 'bg-surface opacity-90' : 'bg-brand-soft/30'
                }`}
              >
                {/* Top Meta Row — Full-width breathing room on mobile */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: `${tier.accentHex}1A`,
                        color: tier.accentHex,
                      }}
                    >
                      <Icon name={iconName} size={15} />
                    </span>
                    {!notif.is_read && (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full bg-brand"
                        aria-label="Chưa đọc"
                      />
                    )}
                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-semibold tabular-nums sm:text-[11px] ${tier.pillClass}`}
                    >
                      {tier.badgeText}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <span className="text-[11px] text-ink-muted tabular-nums">
                      {formatDate(notif.created_at)}
                    </span>
                    {!notif.is_read && (
                      <button
                        type="button"
                        onClick={() => void handleMarkRead(notif)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-hairline bg-surface px-2 text-[11px] font-medium text-ink-secondary transition-colors hover:border-brand-border hover:text-brand-text sm:h-8 sm:rounded-xl sm:px-2.5 sm:text-xs"
                      >
                        <Icon name="check" size={12} />
                        Đã đọc
                      </button>
                    )}
                  </div>
                </div>

                {/* Full-Width Content Block */}
                <div className="mt-2 sm:pl-10">
                  <h3
                    className={`text-sm leading-snug ${
                      notif.is_read ? 'font-medium text-ink' : 'font-semibold text-ink'
                    }`}
                  >
                    {notif.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                    {notif.message}
                  </p>
                </div>

                {/* Forecast Tiles */}
                {(remaining !== undefined || daysLeft !== undefined) && (
                  <div className="mt-3 grid max-w-md grid-cols-2 gap-2 sm:pl-10">
                    {remaining !== undefined && (
                      <div className="rounded-xl border border-hairline bg-surface/85 px-3 py-2">
                        <p className="flex items-center gap-1 text-[10px] font-medium text-ink-muted sm:text-[11px]">
                          <Icon name="wallet" size={12} />
                          <span>{remaining >= 0 ? 'Còn lại' : 'Vượt hạn mức'}</span>
                        </p>
                        <p
                          className={`mt-0.5 text-xs font-bold tabular-nums ${
                            remaining >= 0 ? 'text-ink' : 'text-exceeded'
                          }`}
                        >
                          {formatCurrency(Math.abs(remaining), currency)}
                        </p>
                      </div>
                    )}
                    {daysLeft !== undefined && (
                      <div className="rounded-xl border border-hairline bg-surface/85 px-3 py-2">
                        <p className="flex items-center gap-1 text-[10px] font-medium text-ink-muted sm:text-[11px]">
                          <Icon name="clock" size={12} />
                          <span>Dự kiến hết sau</span>
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-ink tabular-nums">
                          {daysLeft} ngày
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Contextual Action CTAs */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-hairline/80 pt-2.5 sm:gap-2 sm:pl-10">
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon="arrow-right-left"
                    className="h-8 px-2.5 text-[11px] sm:text-xs"
                    onClick={() =>
                      navigate(
                        categoryId
                          ? `/transactions?category_id=${encodeURIComponent(categoryId)}`
                          : '/transactions',
                      )
                    }
                  >
                    Xem giao dịch
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon="layout-dashboard"
                    className="h-8 px-2.5 text-[11px] sm:text-xs"
                    onClick={() => navigate('/')}
                  >
                    Xem ngân sách
                  </Button>
                  <Button
                    variant="soft"
                    size="sm"
                    leftIcon="sliders-horizontal"
                    className="h-8 px-2.5 text-[11px] sm:text-xs"
                    onClick={() => navigate('/budgets')}
                  >
                    Điều chỉnh hạn mức
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
