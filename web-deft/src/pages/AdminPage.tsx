import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AdminFeedbackItem,
  AdminOverviewResponse,
  AdminUserSummary,
  FeedbackCategory,
  FeedbackStatus,
} from '@shared/types';
import { adminApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import {
  buildCsvContent,
  extractApiError,
  formatDate,
  toDateInputValue,
  triggerFileDownload,
} from '@/utils/format';
import { AdminActivityPanel } from '@/components/admin/AdminActivityPanel';
import { AdminBroadcastPanel } from '@/components/admin/AdminBroadcastPanel';
import { AdminThemesPanel } from '@/components/admin/AdminThemesPanel';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Icon } from '@/components/Icon';
import { Skeleton, TableSkeleton } from '@/components/Skeleton';
import { EmptyState, ErrorBanner } from '@/components/StateViews';
import { Badge, Button, Card, Input, Select } from '@/components/ui';

type AdminTab = 'overview' | 'feedback' | 'users' | 'activity' | 'themes' | 'broadcast';

const STATUS_META: Record<
  FeedbackStatus,
  { label: string; tone: 'neutral' | 'brand' | 'safe' | 'warning' }
> = {
  open: { label: 'Đã tiếp nhận', tone: 'brand' },
  triaged: { label: 'Đang kiểm tra', tone: 'warning' },
  resolved: { label: 'Đã xử lý', tone: 'safe' },
  dismissed: { label: 'Đã đóng', tone: 'neutral' },
};

const CATEGORY_META: Record<
  FeedbackCategory,
  { label: string; icon: string; tone: 'exceeded' | 'warning' | 'brand' | 'neutral' }
> = {
  bug: { label: 'Báo lỗi', icon: 'alert-circle', tone: 'exceeded' },
  ux: { label: 'Giao diện / UX', icon: 'sparkles', tone: 'warning' },
  feature: { label: 'Đề xuất mới', icon: 'plus', tone: 'brand' },
  other: { label: 'Khác', icon: 'message-square-plus', tone: 'neutral' },
};

function shortDayLabel(isoDate: string): string {
  const parts = isoDate.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : isoDate;
}

function getEngagementBadge(
  userRow: AdminUserSummary,
): { label: string; tone: 'safe' | 'brand' | 'neutral' } {
  const now = Date.now();
  const createdAgeDays = (now - new Date(userRow.created_at).getTime()) / 86_400_000;
  if (userRow.last_active_at) {
    const activeAgeDays = (now - new Date(userRow.last_active_at).getTime()) / 86_400_000;
    if (activeAgeDays <= 7) return { label: 'Đang dùng', tone: 'safe' };
  }
  if (createdAgeDays <= 3) return { label: 'Mới', tone: 'brand' };
  return { label: 'Ngủ đông', tone: 'neutral' };
}

function pctOf(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}

export const AdminPage: React.FC = () => {
  const { user } = useAuth();
  const { setAdminCleanMode } = useTheme();
  const { showToast } = useToast();

  // Part 8: Lock crisp solid high-contrast surfaces while operating inside /admin.
  useEffect(() => {
    setAdminCleanMode(true);
    return () => setAdminCleanMode(false);
  }, [setAdminCleanMode]);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState<boolean>(true);
  const [overviewError, setOverviewError] = useState<string>('');
  const [forbidden, setForbidden] = useState<boolean>(false);

  // Feedback state + bulk triage
  const [feedbackItems, setFeedbackItems] = useState<AdminFeedbackItem[]>([]);
  const [selectedFeedback, setSelectedFeedback] = useState<AdminFeedbackItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDismissOpen, setBulkDismissOpen] = useState<boolean>(false);
  const [bulkUpdating, setBulkUpdating] = useState<boolean>(false);
  const [fbTotal, setFbTotal] = useState<number>(0);
  const [fbPage, setFbPage] = useState<number>(1);
  const [fbTotalPages, setFbTotalPages] = useState<number>(1);
  const [fbSearchInput, setFbSearchInput] = useState<string>('');
  const [fbSearch, setFbSearch] = useState<string>('');
  const [fbStatusFilter, setFbStatusFilter] = useState<string>('');
  const [fbCategoryFilter, setFbCategoryFilter] = useState<string>('');
  const [loadingFb, setLoadingFb] = useState<boolean>(false);
  const [fbError, setFbError] = useState<string>('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Users state
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [usersTotal, setUsersTotal] = useState<number>(0);
  const [usersPage, setUsersPage] = useState<number>(1);
  const [usersTotalPages, setUsersTotalPages] = useState<number>(1);
  const [userSearchInput, setUserSearchInput] = useState<string>('');
  const [userSearch, setUserSearch] = useState<string>('');
  const [userActivity, setUserActivity] = useState<'all' | 'active_7d' | 'inactive'>('all');
  const [userSort, setUserSort] = useState<'newest' | 'most_transactions'>('newest');
  const [loadingUsers, setLoadingUsers] = useState<boolean>(false);
  const [usersError, setUsersError] = useState<string>('');

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    setOverviewError('');
    try {
      const data = await adminApi.getOverview();
      setOverview(data);
      setForbidden(false);
    } catch (err: any) {
      if (err?.response?.status === 403) {
        setForbidden(true);
      } else {
        setOverviewError(extractApiError(err, 'Không thể tải số liệu tổng quan.'));
      }
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const loadFeedback = useCallback(async () => {
    setLoadingFb(true);
    setFbError('');
    try {
      const res = await adminApi.listFeedback({
        page: fbPage,
        limit: 12,
        ...(fbSearch ? { search: fbSearch } : {}),
        ...(fbStatusFilter ? { status: fbStatusFilter as FeedbackStatus } : {}),
        ...(fbCategoryFilter ? { category: fbCategoryFilter as FeedbackCategory } : {}),
      });
      setFeedbackItems(res.data);
      setSelectedIds([]);
      setFbTotal(res.total);
      setFbTotalPages(Math.max(1, res.totalPages));
    } catch (err: any) {
      if (err?.response?.status === 403) {
        setForbidden(true);
      } else {
        setFbError(extractApiError(err, 'Không thể tải danh sách góp ý.'));
      }
    } finally {
      setLoadingFb(false);
    }
  }, [fbPage, fbSearch, fbStatusFilter, fbCategoryFilter]);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    setUsersError('');
    try {
      const res = await adminApi.listUsers({
        page: usersPage,
        limit: 15,
        ...(userSearch ? { search: userSearch } : {}),
        activity: userActivity,
        sort: userSort,
      });
      setUsers(res.data);
      setUsersTotal(res.total);
      setUsersTotalPages(Math.max(1, res.totalPages));
    } catch (err: any) {
      if (err?.response?.status === 403) {
        setForbidden(true);
      } else {
        setUsersError(extractApiError(err, 'Không thể tải danh sách người dùng.'));
      }
    } finally {
      setLoadingUsers(false);
    }
  }, [usersPage, userSearch, userActivity, userSort]);

  useEffect(() => {
    if (user && user.is_admin === false) {
      setForbidden(true);
      setLoadingOverview(false);
      return;
    }
    void loadOverview();
  }, [user, loadOverview]);

  useEffect(() => {
    if (forbidden || (user && user.is_admin === false)) return;
    if (tab === 'feedback') {
      void loadFeedback();
    } else if (tab === 'users') {
      void loadUsers();
    }
  }, [tab, forbidden, user, loadFeedback, loadUsers]);

  // Escape key closes the feedback detail inspector panel
  useEffect(() => {
    if (!selectedFeedback) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedFeedback(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedFeedback]);

  const handleStatusChange = async (item: AdminFeedbackItem, nextStatus: FeedbackStatus) => {
    if (item.status === nextStatus) return;
    setUpdatingId(item.id);
    try {
      const updated = await adminApi.updateFeedbackStatus(item.id, { status: nextStatus });
      setFeedbackItems((prev) => prev.map((row) => (row.id === item.id ? updated : row)));
      setSelectedFeedback((prev) => (prev && prev.id === item.id ? updated : prev));
      void loadOverview();
      showToast({
        variant: 'success',
        title: 'Đã cập nhật trạng thái',
        description: `Góp ý chuyển sang "${STATUS_META[nextStatus].label}".`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Cập nhật thất bại',
        description: extractApiError(err, 'Vui lòng thử lại.'),
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const executeBulkStatus = async (status: FeedbackStatus) => {
    if (selectedIds.length === 0) return;
    setBulkUpdating(true);
    try {
      const res = await adminApi.bulkUpdateFeedbackStatus({ ids: selectedIds, status });
      setFeedbackItems((prev) =>
        prev.map((row) => (selectedIds.includes(row.id) ? { ...row, status } : row)),
      );
      setSelectedIds([]);
      setBulkDismissOpen(false);
      void loadOverview();
      showToast({
        variant: 'success',
        title: `Đã cập nhật ${res.updated_count} góp ý`,
        description: `Trạng thái mới: "${STATUS_META[status].label}".`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Cập nhật hàng loạt thất bại',
        description: extractApiError(err, 'Vui lòng thử lại.'),
      });
    } finally {
      setBulkUpdating(false);
    }
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllFeedback = () => {
    if (selectedIds.length === feedbackItems.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(feedbackItems.map((item) => item.id));
    }
  };

  const handleExportFeedbackCsv = () => {
    if (feedbackItems.length === 0) {
      showToast({ variant: 'info', title: 'Chưa có góp ý để xuất CSV' });
      return;
    }
    const headers = ['ID', 'Phân loại', 'Trạng thái', 'Nền tảng', 'Trang', 'Người gửi', 'Ngày tạo', 'Nội dung'];
    const rows = feedbackItems.map((item) => [
      item.id,
      CATEGORY_META[item.category]?.label ?? item.category,
      STATUS_META[item.status]?.label ?? item.status,
      item.app_platform,
      item.page_path ?? '',
      item.reporter ? `${item.reporter.display_name} (${item.reporter.masked_email})` : 'Ẩn danh',
      formatDate(item.created_at),
      item.message,
    ]);
    triggerFileDownload(
      buildCsvContent(headers, rows),
      `deft-admin-feedback-${toDateInputValue()}.csv`,
      'text/csv;charset=utf-8',
    );
    showToast({ variant: 'success', title: `Đã xuất ${rows.length} góp ý ra CSV` });
  };

  const handleExportUsersCsv = () => {
    if (users.length === 0) {
      showToast({ variant: 'info', title: 'Chưa có dữ liệu người dùng để xuất CSV' });
      return;
    }
    const headers = ['Tên', 'Email (đã ẩn)', 'Tiền tệ', 'Giao dịch', 'Kỳ NS', 'Mục tiêu', 'Định kỳ', 'Góp ý', 'Hoạt động gần nhất', 'Ngày tạo'];
    const rows = users.map((u) => [
      u.display_name,
      u.masked_email,
      u.currency,
      u.counts.transactions,
      u.counts.budget_periods,
      u.counts.savings_goals,
      u.counts.recurring_transactions,
      u.counts.feedbacks,
      u.last_active_at ? formatDate(u.last_active_at) : 'Chưa có',
      formatDate(u.created_at),
    ]);
    triggerFileDownload(
      buildCsvContent(headers, rows),
      `deft-admin-users-${toDateInputValue()}.csv`,
      'text/csv;charset=utf-8',
    );
    showToast({ variant: 'success', title: `Đã xuất ${rows.length} tài khoản (ẩn PII) ra CSV` });
  };

  const handleRefreshAll = () => {
    void loadOverview();
    if (tab === 'feedback') void loadFeedback();
    if (tab === 'users') void loadUsers();
  };

  if (forbidden) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-exceeded/30 bg-exceeded/10 text-exceeded">
          <Icon name="lock" size={22} forceLucide />
        </div>
        <h2 className="text-base font-bold text-ink">Không có quyền truy cập</h2>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Tài khoản hiện tại không nằm trong danh sách quản trị (<code className="rounded bg-subtle px-1 py-0.5 font-mono text-[11px] text-ink">ADMIN_EMAILS</code>). Vui lòng liên hệ
          chủ dự án nếu bạn cần quyền vận hành.
        </p>
      </Card>
    );
  }

  const totals = overview?.totals;
  const adoption = overview?.adoption;
  const runtime = overview?.runtime;
  const fbCats = overview?.feedback_by_category;
  const activitySeries = (overview?.activity_last_14_days ?? []).map((p) => ({
    label: shortDayLabel(p.date),
    signups: p.signups,
    transactions: p.transactions,
  }));
  const activeRate = pctOf(totals?.active_users_7d ?? 0, totals?.users ?? 0);
  const pendingFeedbackCount = (totals?.feedback_open ?? 0) + (totals?.feedback_triaged ?? 0);

  const adoptionRows = [
    { label: 'Đã lập kỳ ngân sách', value: adoption?.users_with_period ?? 0, icon: 'calendar-range' },
    { label: 'Đã ghi giao dịch', value: adoption?.users_with_transaction ?? 0, icon: 'arrow-right-left' },
    { label: 'Đã tạo mục tiêu tiết kiệm', value: adoption?.users_with_goal ?? 0, icon: 'target' },
    { label: 'Đã đặt giao dịch định kỳ', value: adoption?.users_with_recurring ?? 0, icon: 'refresh-cw' },
    { label: 'Đang bật cảnh báo ngưỡng', value: adoption?.users_with_notifications ?? 0, icon: 'bell' },
  ];

  const runtimeChecks = [
    { label: 'Cơ sở dữ liệu PostgreSQL', ok: Boolean(runtime), detail: runtime ? `${runtime.db_latency_ms} ms` : 'Đang kiểm tra' },
    { label: 'Gửi email (Resend)', ok: Boolean(runtime?.mail_configured), detail: runtime?.mail_configured ? 'Đã cấu hình' : 'Chưa cấu hình' },
    { label: 'Thông báo lỗi tức thì', ok: Boolean(runtime?.feedback_notify_configured), detail: runtime?.feedback_notify_configured ? 'Đã bật' : 'Chưa đặt email nhận' },
    { label: 'Chống bot Turnstile', ok: Boolean(runtime?.turnstile_configured), detail: runtime?.turnstile_configured ? 'Đang bật' : 'Tắt (tương thích mobile)' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold tracking-tight text-ink">Trung tâm quản trị DEFT</h2>
            <Badge tone="safe">
              <span className="inline-flex items-center gap-1">
                <Icon name="shield-check" size={12} forceLucide />
                Ẩn PII · Không xem giao dịch cá nhân
              </span>
            </Badge>
            {runtime && (
              <Badge tone={runtime.environment === 'production' ? 'brand' : 'neutral'}>
                {runtime.environment}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Giám sát sức khỏe bản beta, xử lý góp ý hàng loạt, quản trị ThemeSkin V2 và gửi thông báo hệ thống.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon="bell"
            onClick={() => setTab('broadcast')}
          >
            Phát thông báo
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon="refresh-cw"
            onClick={handleRefreshAll}
            disabled={loadingOverview}
          >
            Làm mới
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
        <div
          role="tablist"
          aria-label="Khu vực quản trị"
          className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-hairline bg-subtle p-1"
        >
          {(
            [
              { id: 'overview', label: 'Tổng quan', icon: 'layout-dashboard' },
              {
                id: 'feedback',
                label: `Hộp góp ý (${totals?.feedback_total ?? fbTotal})`,
                icon: 'message-square-plus',
                badge: pendingFeedbackCount,
              },
              { id: 'users', label: `Người dùng (${totals?.users ?? usersTotal})`, icon: 'users' },
              { id: 'activity', label: 'Nhật ký hoạt động', icon: 'activity' },
              { id: 'themes', label: 'Giao diện & Theme', icon: 'palette' },
              { id: 'broadcast', label: 'Thông báo hệ thống', icon: 'bell' },
            ] as Array<{ id: AdminTab; label: string; icon: string; badge?: number }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-surface text-brand-text shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Icon name={item.icon} size={14} forceLucide />
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {runtime && (
          <span className="text-[11px] text-ink-muted tabular-nums" aria-live="polite">
            {runtime.admin_count} tài khoản quản trị (<code className="rounded bg-subtle px-1 py-0.5 font-mono text-[11px] text-ink">ADMIN_EMAILS</code>)
          </span>
        )}
      </div>

      {overviewError && (
        <ErrorBanner message={overviewError} onRetry={() => void loadOverview()} />
      )}

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-4">
          {loadingOverview && !totals ? (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Skeleton className="h-28 w-full rounded-2xl" />
              <Skeleton className="h-28 w-full rounded-2xl" />
              <Skeleton className="h-28 w-full rounded-2xl" />
              <Skeleton className="h-28 w-full rounded-2xl" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card className="p-4">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium">Tổng người dùng</span>
                  <Icon name="users" size={15} forceLucide />
                </div>
                <p className="mt-2 text-2xl font-bold text-ink tabular-nums">
                  {totals?.users ?? 0}
                </p>
                <p className="mt-1 text-[11px] font-medium text-safe tabular-nums">
                  +{totals?.new_users_7d ?? 0} đăng ký 7 ngày qua
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium">Hoạt động 7 ngày</span>
                  <Icon name="activity" size={15} forceLucide />
                </div>
                <p className="mt-2 text-2xl font-bold text-safe tabular-nums">
                  {totals?.active_users_7d ?? 0}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
                  Tỷ lệ hoạt động: <strong className="text-ink">{activeRate}%</strong>
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium">Góp ý cần xử lý</span>
                  <Icon name="message-square-plus" size={15} forceLucide />
                </div>
                <p className="mt-2 text-2xl font-bold text-brand-text tabular-nums">
                  {pendingFeedbackCount}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
                  <span className={(totals?.feedback_open_bugs ?? 0) > 0 ? 'font-semibold text-exceeded' : ''}>
                    {totals?.feedback_open_bugs ?? 0} lỗi đang mở
                  </span>
                  {' · '}
                  {totals?.feedback_triaged ?? 0} đang kiểm tra
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium">Tổng bản ghi giao dịch</span>
                  <Icon name="arrow-right-left" size={15} forceLucide />
                </div>
                <p className="mt-2 text-2xl font-bold text-ink tabular-nums">
                  {totals?.transactions ?? 0}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
                  {totals?.budget_periods ?? 0} kỳ NS · {totals?.savings_goals ?? 0} mục tiêu · {totals?.recurring_transactions ?? 0} định kỳ
                </p>
              </Card>
            </div>
          )}

          {/* Activity Chart + System Readiness */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="p-4 lg:col-span-2">
              <div className="mb-3">
                <h3 className="text-sm font-bold text-ink">Hoạt động 14 ngày gần nhất</h3>
                <p className="text-[11px] text-ink-muted">
                  So sánh giao dịch được ghi và người dùng đăng ký mới (UTC)
                </p>
              </div>
              {loadingOverview && !overview ? (
                <Skeleton className="h-56 w-full rounded-xl" />
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activitySeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'var(--bg-subtle)', opacity: 0.45 }}
                        contentStyle={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-hairline)',
                          borderRadius: 12,
                          color: 'var(--text-primary)',
                          fontSize: 12,
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar
                        dataKey="transactions"
                        name="Giao dịch mới"
                        fill="var(--brand-primary)"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                      <Bar
                        dataKey="signups"
                        name="Đăng ký mới"
                        fill="#10b981"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-ink">Sức khỏe hệ thống</h3>
                  <p className="text-[11px] text-ink-muted">Trạng thái cấu hình (không lộ khóa bí mật)</p>
                </div>
                <Icon name="shield-check" size={16} className="text-safe" forceLucide />
              </div>
              <div className="space-y-2">
                {runtimeChecks.map((check) => (
                  <div
                    key={check.label}
                    className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-subtle/35 px-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          check.ok ? 'bg-safe' : 'bg-caution'
                        }`}
                      />
                      <span className="truncate text-xs font-medium text-ink">{check.label}</span>
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold text-ink-muted tabular-nums">
                      {check.detail}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Feature Adoption + Feedback Breakdown */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="p-4">
              <h3 className="text-sm font-bold text-ink">Mức độ dùng tính năng</h3>
              <p className="text-[11px] text-ink-muted">
                Tỷ lệ tài khoản đã kích hoạt từng mô-đun trên tổng {totals?.users ?? 0} người dùng
              </p>
              <div className="mt-4 space-y-3">
                {adoptionRows.map((row) => {
                  const pct = pctOf(row.value, totals?.users ?? 0);
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium text-ink">
                          <Icon name={row.icon} size={13} className="text-ink-muted" forceLucide />
                          {row.label}
                        </span>
                        <span className="font-semibold text-ink tabular-nums">
                          {row.value} <span className="font-normal text-ink-muted">({pct}%)</span>
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-subtle">
                        <div
                          className="h-full rounded-full bg-brand transition-[width] duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-ink">Phân tích góp ý</h3>
                  <p className="text-[11px] text-ink-muted">
                    Tổng <strong className="text-ink tabular-nums">{totals?.feedback_total ?? 0}</strong> phản hồi theo trạng thái &amp; loại
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setTab('feedback')}>
                  Mở hộp góp ý
                </Button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {(
                  [
                    ['open', totals?.feedback_open ?? 0],
                    ['triaged', totals?.feedback_triaged ?? 0],
                    ['resolved', totals?.feedback_resolved ?? 0],
                    ['dismissed', totals?.feedback_dismissed ?? 0],
                  ] as Array<[FeedbackStatus, number]>
                ).map(([key, count]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setFbStatusFilter(key);
                      setFbPage(1);
                      setTab('feedback');
                    }}
                    className="flex items-center justify-between rounded-xl border border-hairline bg-subtle/35 px-3 py-2.5 text-left transition-colors hover:border-brand-border hover:bg-brand-soft/40"
                  >
                    <Badge tone={STATUS_META[key].tone}>{STATUS_META[key].label}</Badge>
                    <span className="text-sm font-bold text-ink tabular-nums">{count}</span>
                  </button>
                ))}
              </div>

              <div className="mt-4 border-t border-hairline pt-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  Theo phân loại
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      ['bug', fbCats?.bug ?? 0],
                      ['ux', fbCats?.ux ?? 0],
                      ['feature', fbCats?.feature ?? 0],
                      ['other', fbCats?.other ?? 0],
                    ] as Array<[FeedbackCategory, number]>
                  ).map(([cat, count]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setFbCategoryFilter(cat);
                        setFbPage(1);
                        setTab('feedback');
                      }}
                      className="rounded-xl border border-hairline bg-surface px-2.5 py-2 text-center transition-colors hover:border-brand-border"
                    >
                      <p className="text-base font-bold text-ink tabular-nums">{count}</p>
                      <p className="text-[11px] text-ink-muted">{CATEGORY_META[cat].label}</p>
                    </button>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: FEEDBACK INBOX + BULK ACTIONS + PEEK INSPECTOR */}
      {tab === 'feedback' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className={`p-4 sm:p-5 ${selectedFeedback ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setFbPage(1);
                  setFbSearch(fbSearchInput.trim());
                }}
                className="flex flex-wrap items-end gap-2"
              >
                <div className="w-56">
                  <Input
                    id="admin-fb-search"
                    label="Tìm nội dung / đường dẫn"
                    placeholder="Ví dụ: /analytics, lỗi..."
                    value={fbSearchInput}
                    onChange={(e) => setFbSearchInput(e.target.value)}
                  />
                </div>
                <div className="w-36">
                  <Select
                    id="admin-fb-status"
                    label="Trạng thái"
                    value={fbStatusFilter}
                    onChange={(e) => {
                      setFbStatusFilter(e.target.value);
                      setFbPage(1);
                    }}
                  >
                    <option value="">Tất cả</option>
                    <option value="open">Đã tiếp nhận</option>
                    <option value="triaged">Đang kiểm tra</option>
                    <option value="resolved">Đã xử lý</option>
                    <option value="dismissed">Đã đóng</option>
                  </Select>
                </div>
                <div className="w-36">
                  <Select
                    id="admin-fb-category"
                    label="Phân loại"
                    value={fbCategoryFilter}
                    onChange={(e) => {
                      setFbCategoryFilter(e.target.value);
                      setFbPage(1);
                    }}
                  >
                    <option value="">Tất cả</option>
                    <option value="bug">Báo lỗi</option>
                    <option value="ux">Giao diện / UX</option>
                    <option value="feature">Đề xuất mới</option>
                    <option value="other">Khác</option>
                  </Select>
                </div>
                <Button type="submit" variant="secondary" size="md" leftIcon="search">
                  Lọc
                </Button>
                {(fbSearch || fbStatusFilter || fbCategoryFilter) && (
                  <Button
                    variant="ghost"
                    size="md"
                    onClick={() => {
                      setFbSearchInput('');
                      setFbSearch('');
                      setFbStatusFilter('');
                      setFbCategoryFilter('');
                      setFbPage(1);
                    }}
                  >
                    Xóa lọc
                  </Button>
                )}
              </form>
              <Button variant="secondary" size="sm" leftIcon="download" onClick={handleExportFeedbackCsv}>
                Xuất CSV
              </Button>
            </div>

            {/* Bulk Selection Bar */}
            {feedbackItems.length > 0 && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-subtle/40 px-3 py-2 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-ink">
                  <input
                    type="checkbox"
                    aria-label="Chọn tất cả góp ý trên trang"
                    checked={feedbackItems.length > 0 && selectedIds.length === feedbackItems.length}
                    onChange={toggleSelectAllFeedback}
                    className="h-4 w-4 rounded border-hairline accent-brand"
                  />
                  <span>
                    {selectedIds.length > 0
                      ? `Đã chọn ${selectedIds.length} góp ý`
                      : `Chọn tất cả (${feedbackItems.length})`}
                  </span>
                </label>

                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={bulkUpdating}
                      onClick={() => void executeBulkStatus('triaged')}
                    >
                      Đang kiểm tra
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={bulkUpdating}
                      onClick={() => void executeBulkStatus('resolved')}
                    >
                      Đã xử lý
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={bulkUpdating}
                      onClick={() => setBulkDismissOpen(true)}
                    >
                      Đóng hàng loạt
                    </Button>
                  </div>
                )}
              </div>
            )}

            {fbError && <ErrorBanner message={fbError} onRetry={() => void loadFeedback()} />}

            {loadingFb ? (
              <TableSkeleton rows={4} />
            ) : feedbackItems.length === 0 ? (
              <EmptyState
                icon="message-square-plus"
                title="Chưa có góp ý phù hợp"
                description="Thử thay đổi bộ lọc hoặc đợi phản hồi mới từ người dùng beta."
              />
            ) : (
              <div className="space-y-2.5">
                {feedbackItems.map((item) => {
                  const statusMeta = STATUS_META[item.status] ?? STATUS_META.open;
                  const catMeta = CATEGORY_META[item.category] ?? CATEGORY_META.other;
                  const isSelected = selectedFeedback?.id === item.id;
                  const isChecked = selectedIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedFeedback(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedFeedback(item);
                        }
                      }}
                      className={`flex cursor-pointer flex-col gap-3 rounded-xl border p-3.5 transition-colors focus:outline-none focus:ring-2 focus:ring-brand/40 sm:flex-row sm:items-start sm:justify-between ${
                        isSelected
                          ? 'border-brand bg-brand-soft/35'
                          : 'border-hairline bg-subtle/25 hover:border-brand-border hover:bg-subtle/50'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <input
                          type="checkbox"
                          aria-label={`Chọn góp ý ${item.id}`}
                          checked={isChecked}
                          onChange={() => toggleSelectId(item.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1 h-4 w-4 shrink-0 rounded border-hairline accent-brand"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink">
                              <Icon name={catMeta.icon} size={13} forceLucide />
                              {catMeta.label}
                            </span>
                            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                            <span className="rounded-md border border-hairline bg-surface px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                              {item.app_platform}
                            </span>
                            {item.page_path && (
                              <code className="text-[11px] text-ink-muted">{item.page_path}</code>
                            )}
                          </div>
                          <p className="line-clamp-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                            {item.message}
                          </p>
                          <p className="text-[11px] text-ink-muted tabular-nums">
                            {item.reporter
                              ? `${item.reporter.display_name} (${item.reporter.masked_email})`
                              : 'Tài khoản ẩn danh'}
                            {' · '}
                            {formatDate(item.created_at)}
                          </p>
                        </div>
                      </div>
                      <div
                        className="w-full shrink-0 pl-7 sm:w-36 sm:pl-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Select
                          aria-label={`Đổi trạng thái góp ý ${item.id}`}
                          value={item.status}
                          disabled={updatingId === item.id}
                          onChange={(e) =>
                            void handleStatusChange(item, e.target.value as FeedbackStatus)
                          }
                        >
                          <option value="open">Đã tiếp nhận</option>
                          <option value="triaged">Đang kiểm tra</option>
                          <option value="resolved">Đã xử lý</option>
                          <option value="dismissed">Đã đóng</option>
                        </Select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {fbTotalPages > 1 && (
              <div className="mt-4 flex items-center justify-between text-xs text-ink-muted">
                <span className="tabular-nums" aria-live="polite">
                  Trang {fbPage} / {fbTotalPages} ({fbTotal} mục)
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={fbPage <= 1}
                    onClick={() => setFbPage((p) => Math.max(1, p - 1))}
                  >
                    Trước
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={fbPage >= fbTotalPages}
                    onClick={() => setFbPage((p) => Math.min(fbTotalPages, p + 1))}
                  >
                    Sau
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {selectedFeedback && (
            <Card className="h-fit space-y-4 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2 border-b border-hairline pb-3">
                <div>
                  <h3 className="text-sm font-bold text-ink">Chi tiết góp ý</h3>
                  <p className="mt-0.5 font-mono text-[10px] text-ink-muted">{selectedFeedback.id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFeedback(null)}
                  aria-label="Đóng chi tiết góp ý"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink"
                >
                  <Icon name="x" size={15} forceLucide />
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">Phân loại</span>
                  <span className="font-semibold text-ink">
                    {CATEGORY_META[selectedFeedback.category]?.label ?? selectedFeedback.category}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">Nền tảng</span>
                  <span className="font-medium text-ink">{selectedFeedback.app_platform}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">Trang gửi</span>
                  <code className="text-[11px] text-ink">{selectedFeedback.page_path ?? '—'}</code>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">Người gửi</span>
                  <span className="text-right font-medium text-ink">
                    {selectedFeedback.reporter
                      ? `${selectedFeedback.reporter.display_name} (${selectedFeedback.reporter.masked_email})`
                      : 'Ẩn danh'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">Cập nhật</span>
                  <span className="tabular-nums text-ink">{formatDate(selectedFeedback.updated_at)}</span>
                </div>
              </div>

              <div className="rounded-xl border border-hairline bg-subtle/40 p-3">
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-ink">
                  {selectedFeedback.message}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  Chuyển trạng thái nhanh
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(['open', 'triaged', 'resolved', 'dismissed'] as FeedbackStatus[]).map((st) => (
                    <Button
                      key={st}
                      variant={selectedFeedback.status === st ? 'primary' : 'secondary'}
                      size="sm"
                      disabled={updatingId === selectedFeedback.id}
                      onClick={() => void handleStatusChange(selectedFeedback, st)}
                    >
                      {STATUS_META[st].label}
                    </Button>
                  ))}
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 3: ANONYMIZED USER DIRECTORY (Desktop Table + Mobile Cards) */}
      {tab === 'users' && (
        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setUsersPage(1);
                setUserSearch(userSearchInput.trim());
              }}
              className="flex flex-wrap items-end gap-2"
            >
              <div className="w-56">
                <Input
                  id="admin-user-search"
                  label="Tìm theo tên hiển thị"
                  placeholder="Nhập tên người dùng..."
                  value={userSearchInput}
                  onChange={(e) => setUserSearchInput(e.target.value)}
                />
              </div>
              <div className="w-40">
                <Select
                  id="admin-user-activity"
                  label="Hoạt động"
                  value={userActivity}
                  onChange={(e) => {
                    setUserActivity(e.target.value as 'all' | 'active_7d' | 'inactive');
                    setUsersPage(1);
                  }}
                >
                  <option value="all">Tất cả</option>
                  <option value="active_7d">Hoạt động 7 ngày</option>
                  <option value="inactive">Ngủ đông</option>
                </Select>
              </div>
              <div className="w-44">
                <Select
                  id="admin-user-sort"
                  label="Sắp xếp"
                  value={userSort}
                  onChange={(e) => {
                    setUserSort(e.target.value as 'newest' | 'most_transactions');
                    setUsersPage(1);
                  }}
                >
                  <option value="newest">Mới đăng ký nhất</option>
                  <option value="most_transactions">Nhiều giao dịch nhất</option>
                </Select>
              </div>
              <Button type="submit" variant="secondary" size="md" leftIcon="search">
                Tìm
              </Button>
              {(userSearch || userActivity !== 'all' || userSort !== 'newest') && (
                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    setUserSearchInput('');
                    setUserSearch('');
                    setUserActivity('all');
                    setUserSort('newest');
                    setUsersPage(1);
                  }}
                >
                  Xóa lọc
                </Button>
              )}
            </form>
            <Button variant="secondary" size="sm" leftIcon="download" onClick={handleExportUsersCsv}>
              Xuất CSV
            </Button>
          </div>

          {usersError && <ErrorBanner message={usersError} onRetry={() => void loadUsers()} />}

          {loadingUsers ? (
            <TableSkeleton rows={5} />
          ) : users.length === 0 ? (
            <EmptyState
              icon="users"
              title="Không tìm thấy người dùng"
              description="Thử từ khóa khác hoặc xóa bộ lọc."
            />
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="space-y-2.5 md:hidden">
                {users.map((row) => {
                  const eng = getEngagementBadge(row);
                  return (
                    <div
                      key={row.id}
                      className="space-y-2.5 rounded-xl border border-hairline bg-subtle/30 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-border bg-brand-soft text-xs font-bold text-brand-text">
                            {row.display_name.slice(0, 1).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">{row.display_name}</p>
                            <p className="font-mono text-[10px] text-ink-muted">{row.masked_email}</p>
                          </div>
                        </div>
                        <Badge tone={eng.tone}>{eng.label}</Badge>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-surface p-2 text-center text-[11px]">
                        <div>
                          <p className="font-bold text-ink tabular-nums">{row.counts.transactions}</p>
                          <p className="text-[10px] text-ink-muted">GD</p>
                        </div>
                        <div>
                          <p className="font-bold text-ink tabular-nums">{row.counts.budget_periods}</p>
                          <p className="text-[10px] text-ink-muted">Kỳ</p>
                        </div>
                        <div>
                          <p className="font-bold text-ink tabular-nums">{row.counts.savings_goals}</p>
                          <p className="text-[10px] text-ink-muted">MT</p>
                        </div>
                        <div>
                          <p className="font-bold text-ink tabular-nums">{row.counts.feedbacks}</p>
                          <p className="text-[10px] text-ink-muted">Góp ý</p>
                        </div>
                      </div>
                      <p className="text-[10px] text-ink-muted tabular-nums">
                        Tạo: {formatDate(row.created_at)} · Gần nhất:{' '}
                        {row.last_active_at ? formatDate(row.last_active_at) : '—'}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-hairline text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      <th className="py-2.5 pr-3">Người dùng</th>
                      <th className="py-2.5 pr-3">Trạng thái</th>
                      <th className="py-2.5 pr-3">Tiền tệ</th>
                      <th className="py-2.5 pr-3 text-right">GD</th>
                      <th className="py-2.5 pr-3 text-right">Kỳ NS</th>
                      <th className="py-2.5 pr-3 text-right">Mục tiêu</th>
                      <th className="py-2.5 pr-3 text-right">Định kỳ</th>
                      <th className="py-2.5 pr-3 text-right">Góp ý</th>
                      <th className="py-2.5 pr-3 text-right">Gần nhất</th>
                      <th className="py-2.5 text-right">Ngày tạo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {users.map((row) => {
                      const eng = getEngagementBadge(row);
                      return (
                        <tr key={row.id} className="hover:bg-subtle/40">
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-brand-border bg-brand-soft text-[11px] font-bold text-brand-text">
                                {row.display_name.slice(0, 1).toUpperCase()}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-ink">{row.display_name}</p>
                                <p className="font-mono text-[10px] text-ink-muted">{row.masked_email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 pr-3">
                            <Badge tone={eng.tone}>{eng.label}</Badge>
                          </td>
                          <td className="py-2.5 pr-3 text-ink-secondary">{row.currency}</td>
                          <td className="py-2.5 pr-3 text-right font-semibold text-ink tabular-nums">
                            {row.counts.transactions}
                          </td>
                          <td className="py-2.5 pr-3 text-right text-ink tabular-nums">
                            {row.counts.budget_periods}
                          </td>
                          <td className="py-2.5 pr-3 text-right text-ink tabular-nums">
                            {row.counts.savings_goals}
                          </td>
                          <td className="py-2.5 pr-3 text-right text-ink tabular-nums">
                            {row.counts.recurring_transactions}
                          </td>
                          <td className="py-2.5 pr-3 text-right text-ink tabular-nums">
                            {row.counts.feedbacks}
                          </td>
                          <td className="py-2.5 pr-3 text-right text-ink-muted tabular-nums">
                            {row.last_active_at ? formatDate(row.last_active_at) : '—'}
                          </td>
                          <td className="py-2.5 text-right text-ink-muted tabular-nums">
                            {formatDate(row.created_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {usersTotalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-xs text-ink-muted">
              <span className="tabular-nums" aria-live="polite">
                Trang {usersPage} / {usersTotalPages} ({usersTotal} người dùng)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={usersPage <= 1}
                  onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                >
                  Trước
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={usersPage >= usersTotalPages}
                  onClick={() => setUsersPage((p) => Math.min(usersTotalPages, p + 1))}
                >
                  Sau
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* TAB 4: PRIVACY-MINIMIZED ACTIVITY LOGS */}
      {tab === 'activity' && <AdminActivityPanel />}

      {/* TAB 5: DEFT-NATIVE THEME STUDIO & ADOPTION */}
      {tab === 'themes' && <AdminThemesPanel overview={overview} />}

      {/* TAB 5: DEFT-NATIVE SYSTEM BROADCAST */}
      {tab === 'broadcast' && <AdminBroadcastPanel overview={overview} />}

      <ConfirmDialog
        open={bulkDismissOpen}
        danger
        title="Xác nhận đóng hàng loạt"
        description={`Bạn sắp chuyển ${selectedIds.length} góp ý đã chọn sang trạng thái "Đã đóng". Mọi thao tác sẽ được ghi nhận vào audit log.`}
        confirmLabel="Đóng hàng loạt"
        loading={bulkUpdating}
        onConfirm={() => void executeBulkStatus('dismissed')}
        onCancel={() => setBulkDismissOpen(false)}
      />
    </div>
  );
};
