import React, { useCallback, useEffect, useState } from 'react';
import type { ActivityCategory, AdminActivityLogItem } from '@shared/types';
import { adminApi } from '@/api/services';
import { useToast } from '@/contexts/ToastContext';
import {
  buildCsvContent,
  extractApiError,
  formatDate,
  toDateInputValue,
  triggerFileDownload,
} from '@/utils/format';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Icon } from '@/components/Icon';
import { TableSkeleton } from '@/components/Skeleton';
import { EmptyState, ErrorBanner } from '@/components/StateViews';
import { Badge, Button, Card, Input, Select } from '@/components/ui';

const CATEGORY_META: Record<
  ActivityCategory,
  { label: string; tone: 'brand' | 'safe' | 'warning'; icon: string }
> = {
  auth: { label: 'Tài khoản', tone: 'brand', icon: 'shield' },
  feature: { label: 'Tính năng', tone: 'safe', icon: 'sparkles' },
  admin: { label: 'Quản trị', tone: 'warning', icon: 'shield-check' },
};

const ACTION_LABELS: Record<string, string> = {
  'auth.register': 'Đăng ký tài khoản',
  'auth.login': 'Đăng nhập',
  'auth.password_changed': 'Đổi mật khẩu',
  'auth.password_reset': 'Đặt lại mật khẩu',
  'user.data_exported': 'Xuất dữ liệu cá nhân (JSON)',
  'user.account_deleted': 'Xóa vĩnh viễn tài khoản',
  'transaction.created': 'Ghi giao dịch mới',
  'period.created': 'Tạo kỳ ngân sách',
  'period.closed': 'Đóng kỳ ngân sách',
  'goal.created': 'Tạo mục tiêu tiết kiệm',
  'recurring.applied': 'Ghi giao dịch định kỳ',
  'theme.updated': 'Đổi giao diện / chế độ',
  'wrapped.viewed': 'Xem DEFT Wrapped',
  'feedback.submitted': 'Gửi góp ý / báo lỗi',
  'admin.feedback_status_updated': 'Cập nhật trạng thái góp ý',
  'admin.feedback_bulk_updated': 'Cập nhật góp ý hàng loạt',
  'admin.broadcast_sent': 'Phát thông báo hệ thống',
  'admin.theme_upserted': 'Lưu cấu hình theme',
  'admin.theme_status_updated': 'Đổi trạng thái theme',
  'admin.theme_deleted': 'Xóa theme đã đăng',
  'admin.activity_pruned': 'Dọn nhật ký hoạt động cũ',
};

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    return `${formatDate(iso)} ${time}`;
  } catch {
    return formatDate(iso);
  }
}

function summarizeMetadata(meta?: Record<string, unknown> | null): string {
  if (!meta) return '—';
  const parts: string[] = [];
  if (typeof meta.type === 'string') {
    parts.push(meta.type === 'income' ? 'Thu nhập' : meta.type === 'expense' ? 'Chi tiêu' : meta.type);
  }
  if (typeof meta.frequency === 'string') parts.push(`Lặp: ${meta.frequency}`);
  if (typeof meta.pack_id === 'string') parts.push(`Theme: ${meta.pack_id}`);
  if (typeof meta.theme === 'string') parts.push(`Chế độ: ${meta.theme}`);
  if (typeof meta.variant === 'string') parts.push(`Mẫu: ${meta.variant}`);
  if (typeof meta.source === 'string') parts.push(`Nguồn: ${meta.source}`);
  if (typeof meta.category === 'string') parts.push(`Loại: ${meta.category}`);
  if (typeof meta.platform === 'string') parts.push(`Nền tảng: ${meta.platform}`);
  if (typeof meta.audience === 'string') parts.push(`Nhóm: ${meta.audience}`);
  if (typeof meta.sent_count === 'number') parts.push(`Đã gửi: ${meta.sent_count}`);
  if (typeof meta.target_count === 'number') parts.push(`Số mục: ${meta.target_count}`);
  if (typeof meta.from_status === 'string' && typeof meta.to_status === 'string') {
    parts.push(`${meta.from_status} → ${meta.to_status}`);
  } else if (typeof meta.to_status === 'string') {
    parts.push(`→ ${meta.to_status}`);
  } else if (typeof meta.status === 'string') {
    parts.push(`Trạng thái: ${meta.status}`);
  }
  if (typeof meta.deleted_count === 'number') parts.push(`Đã xóa: ${meta.deleted_count}`);
  if (typeof meta.retention_days === 'number') parts.push(`Giữ ${meta.retention_days} ngày`);
  if (typeof meta.has_deadline === 'boolean') {
    parts.push(meta.has_deadline ? 'Có hạn' : 'Không hạn');
  }
  return parts.length > 0 ? parts.join(' · ') : '—';
}

export const AdminActivityPanel: React.FC = () => {
  const { showToast } = useToast();

  const [items, setItems] = useState<AdminActivityLogItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [categoryFilter, setCategoryFilter] = useState<'' | ActivityCategory>('');
  const [days, setDays] = useState<number>(30);
  const [searchInput, setSearchInput] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [pruneOpen, setPruneOpen] = useState<boolean>(false);
  const [pruning, setPruning] = useState<boolean>(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listActivityLogs({
        page,
        limit: 20,
        days,
        ...(categoryFilter ? { category: categoryFilter } : {}),
        ...(search ? { search } : {}),
      });
      setItems(res.data);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages));
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải nhật ký hoạt động.'));
    } finally {
      setLoading(false);
    }
  }, [page, days, categoryFilter, search]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleExportCsv = () => {
    if (items.length === 0) {
      showToast({ variant: 'info', title: 'Chưa có dữ liệu nhật ký để xuất CSV' });
      return;
    }
    const headers = ['Thời gian', 'Nhóm', 'Sự kiện', 'Mã sự kiện', 'Người dùng', 'Email (đã ẩn)', 'Chi tiết an toàn'];
    const rows = items.map((item) => [
      formatDateTime(item.created_at),
      CATEGORY_META[item.category]?.label ?? item.category,
      ACTION_LABELS[item.action] ?? item.action,
      item.action,
      item.actor?.display_name ?? 'Đã ẩn danh',
      item.actor?.masked_email ?? '—',
      summarizeMetadata(item.metadata),
    ]);
    triggerFileDownload(
      buildCsvContent(headers, rows),
      `deft-admin-activity-${toDateInputValue()}.csv`,
      'text/csv;charset=utf-8',
    );
    showToast({ variant: 'success', title: `Đã xuất ${rows.length} dòng nhật ký ra CSV` });
  };

  const handleConfirmPrune = async () => {
    setPruning(true);
    try {
      const res = await adminApi.pruneActivityLogs(90);
      showToast({
        variant: 'success',
        title: `Đã dọn ${res.deleted_count} bản ghi cũ hơn ${res.retention_days} ngày`,
      });
      setPruneOpen(false);
      setPage(1);
      await loadLogs();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể dọn nhật ký',
        description: extractApiError(err),
      });
    } finally {
      setPruning(false);
    }
  };

  return (
    <Card padding="none" className="overflow-hidden">
      {/* Privacy Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-hairline bg-subtle/60 px-4 py-3 sm:px-5">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-safe/10 text-safe">
            <Icon name="shield-check" size={14} forceLucide />
          </span>
          <p className="text-xs leading-relaxed text-ink-secondary">
            Chỉ lưu <strong className="text-ink">loại sự kiện vận hành</strong> (tối đa 90 ngày, tuân thủ Nghị định 13/2023/NĐ-CP). Tuyệt đối <strong className="text-ink">không lưu</strong> số tiền, ghi chú, ảnh hóa đơn, mật khẩu hay token.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon="download"
            disabled={items.length === 0}
            onClick={handleExportCsv}
          >
            Xuất CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon="trash-2"
            onClick={() => setPruneOpen(true)}
            className="text-exceeded hover:bg-exceeded/10 hover:text-exceeded"
          >
            Dọn log &gt; 90 ngày
          </Button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="space-y-3 border-b border-hairline px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div
            role="group"
            aria-label="Lọc nhóm nhật ký"
            className="inline-flex flex-wrap gap-1 rounded-xl border border-hairline bg-subtle p-1"
          >
            {(
              [
                { value: '', label: 'Tất cả' },
                { value: 'auth', label: 'Tài khoản' },
                { value: 'feature', label: 'Tính năng' },
                { value: 'admin', label: 'Quản trị' },
              ] as Array<{ value: '' | ActivityCategory; label: string }>
            ).map((opt) => (
              <button
                key={opt.value || 'all'}
                type="button"
                aria-pressed={categoryFilter === opt.value}
                onClick={() => {
                  setCategoryFilter(opt.value);
                  setPage(1);
                }}
                className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  categoryFilter === opt.value
                    ? 'bg-surface text-brand-text shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-ink-muted tabular-nums">
            {total} sự kiện trong {days} ngày gần nhất
          </span>
        </div>

        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <Input
              id="admin-activity-search"
              label="Tìm theo tên hoặc mã sự kiện"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="VD: Minh Anh, auth.login, wrapped..."
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              id="admin-activity-days"
              label="Khoảng thời gian"
              value={String(days)}
              onChange={(e) => {
                setDays(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value="7">7 ngày gần nhất</option>
              <option value="30">30 ngày gần nhất</option>
              <option value="90">90 ngày gần nhất</option>
            </Select>
          </div>
          <div className="flex items-end gap-2 sm:col-span-3">
            <Button type="submit" variant="primary" size="md" leftIcon="search" className="flex-1">
              Lọc
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              aria-label="Làm mới nhật ký"
              leftIcon="refresh-cw"
              onClick={() => void loadLogs()}
            />
          </div>
        </form>
      </div>

      {error && (
        <div className="p-4">
          <ErrorBanner message={error} onRetry={() => void loadLogs()} />
        </div>
      )}

      {loading ? (
        <div className="p-4">
          <TableSkeleton rows={6} />
        </div>
      ) : items.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon="activity"
            title="Chưa có nhật ký hoạt động"
            description="Các sự kiện đăng nhập, dùng tính năng và thao tác quản trị mới sẽ xuất hiện tại đây."
          />
        </div>
      ) : (
        <>
          {/* Mobile Compact List */}
          <div className="divide-y divide-hairline md:hidden">
            {items.map((item) => {
              const cat = CATEGORY_META[item.category] ?? CATEGORY_META.feature;
              return (
                <div key={item.id} className="space-y-1.5 px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={cat.tone}>{cat.label}</Badge>
                    <span className="text-[11px] text-ink-muted tabular-nums">
                      {formatDateTime(item.created_at)}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-ink">
                    {ACTION_LABELS[item.action] ?? item.action}
                  </p>
                  <p className="font-mono text-[11px] text-ink-muted">{item.action}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-secondary">
                    <span>
                      {item.actor ? `${item.actor.display_name} (${item.actor.masked_email})` : 'Đã ẩn danh'}
                    </span>
                    <span className="text-ink-muted">{summarizeMetadata(item.metadata)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Aligned Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline bg-subtle/70 text-[11px] font-semibold text-ink-muted">
                  <th className="px-5 py-3">Thời gian</th>
                  <th className="px-4 py-3">Nhóm</th>
                  <th className="px-4 py-3">Sự kiện</th>
                  <th className="px-4 py-3">Người thực hiện</th>
                  <th className="px-5 py-3">Chi tiết an toàn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {items.map((item) => {
                  const cat = CATEGORY_META[item.category] ?? CATEGORY_META.feature;
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-subtle/50">
                      <td className="whitespace-nowrap px-5 py-3 text-ink-secondary tabular-nums">
                        {formatDateTime(item.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={cat.tone}>{cat.label}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">
                          {ACTION_LABELS[item.action] ?? item.action}
                        </p>
                        <code className="text-[10px] text-ink-muted">{item.action}</code>
                      </td>
                      <td className="px-4 py-3">
                        {item.actor ? (
                          <div>
                            <p className="font-medium text-ink">{item.actor.display_name}</p>
                            <p className="text-[11px] text-ink-muted">{item.actor.masked_email}</p>
                          </div>
                        ) : (
                          <span className="text-ink-muted">Đã ẩn danh</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-ink-secondary">
                        {summarizeMetadata(item.metadata)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline px-5 py-3 text-xs text-ink-muted">
            <span className="tabular-nums">
              Trang {page}/{totalPages} · {total} sự kiện
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Trước
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Sau
              </Button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={pruneOpen}
        danger
        title="Dọn nhật ký cũ hơn 90 ngày?"
        description="Các bản ghi sự kiện tạo trước mốc 90 ngày sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu."
        confirmLabel="Dọn ngay"
        loading={pruning}
        onCancel={() => setPruneOpen(false)}
        onConfirm={() => void handleConfirmPrune()}
      />
    </Card>
  );
};
