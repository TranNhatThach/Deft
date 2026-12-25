import React, { useState } from 'react';
import type { AdminBroadcastAudience, AdminOverviewResponse } from '@shared/types';
import { adminApi } from '@/api/services';
import { useToast } from '@/contexts/ToastContext';
import { extractApiError } from '@/utils/format';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Icon } from '@/components/Icon';
import { Badge, Button, Card, Input, Select, Textarea } from '@/components/ui';

interface AdminBroadcastPanelProps {
  overview: AdminOverviewResponse | null;
}

const AUDIENCE_LABEL: Record<AdminBroadcastAudience, string> = {
  all: 'Tất cả người dùng',
  active_7d: 'Người dùng hoạt động 7 ngày qua',
  notifications_on: 'Tài khoản đang bật thông báo',
};

export const AdminBroadcastPanel: React.FC<AdminBroadcastPanelProps> = ({ overview }) => {
  const { showToast } = useToast();
  const [title, setTitle] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [audience, setAudience] = useState<AdminBroadcastAudience>('notifications_on');
  const [error, setError] = useState<string>('');
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);

  const estimatedCount =
    audience === 'all'
      ? overview?.totals.users ?? 0
      : audience === 'active_7d'
        ? overview?.totals.active_users_7d ?? 0
        : overview?.adoption.users_with_notifications ?? 0;

  const handleRequestSend = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 3) {
      setError('Tiêu đề thông báo cần ít nhất 3 ký tự.');
      return;
    }
    if (message.trim().length < 5) {
      setError('Nội dung thông báo cần ít nhất 5 ký tự.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSend = async () => {
    setSending(true);
    try {
      const res = await adminApi.broadcastAnnouncement({
        title: title.trim(),
        message: message.trim(),
        audience,
      });
      setTitle('');
      setMessage('');
      setConfirmOpen(false);
      showToast({
        variant: 'success',
        title: 'Đã phát thông báo thành công',
        description: `Đã gửi tới ${res.sent_count} tài khoản (${AUDIENCE_LABEL[res.audience]}).`,
      });
    } catch (err) {
      setError(extractApiError(err, 'Không thể phát thông báo. Vui lòng thử lại.'));
      setConfirmOpen(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="p-4 sm:p-5 lg:col-span-2">
        <div className="mb-4 border-b border-hairline pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-ink">Phát thông báo hệ thống (Hộp thư Web &amp; Mobile)</h3>
            <Badge tone="brand">Gửi thật qua bảng notifications</Badge>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Dùng để công bố tính năng mới, phát hành theme theo mùa, lịch bảo trì hoặc hướng dẫn người dùng beta. Giới hạn 5 lần gửi/phút.
          </p>
        </div>

        <form onSubmit={handleRequestSend} className="space-y-4" noValidate>
          <Select
            id="admin-broadcast-audience"
            label="Đối tượng nhận"
            value={audience}
            disabled={sending}
            onChange={(e) => setAudience(e.target.value as AdminBroadcastAudience)}
          >
            <option value="notifications_on">
              Tài khoản đang bật thông báo (~{overview?.adoption.users_with_notifications ?? 0})
            </option>
            <option value="active_7d">
              Hoạt động 7 ngày gần nhất (~{overview?.totals.active_users_7d ?? 0})
            </option>
            <option value="all">
              Tất cả người dùng (~{overview?.totals.users ?? 0})
            </option>
          </Select>

          <Input
            id="admin-broadcast-title"
            label="Tiêu đề thông báo"
            maxLength={120}
            required
            disabled={sending}
            placeholder="Ví dụ: Ra mắt giao diện Mùa Xuân & tính năng Góp ý mới"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError('');
            }}
          />

          <div>
            <Textarea
              id="admin-broadcast-message"
              label="Nội dung thông báo"
              rows={5}
              maxLength={1000}
              required
              disabled={sending}
              placeholder="Mô tả ngắn gọn thay đổi hoặc hướng dẫn người dùng..."
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setError('');
              }}
            />
            <p className="mt-1 text-right text-[11px] text-ink-muted tabular-nums">
              {message.length}/1000
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-exceeded/30 bg-exceeded/5 px-3 py-2 text-xs text-exceeded"
            >
              <Icon name="alert-circle" size={14} className="mt-0.5 shrink-0" forceLucide />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-xs text-ink-muted tabular-nums">
              Ước tính gửi tới <strong className="text-ink">{estimatedCount}</strong> người dùng
            </span>
            <Button
              type="submit"
              variant="primary"
              size="md"
              leftIcon="bell"
              disabled={sending}
            >
              Xem xác nhận &amp; gửi
            </Button>
          </div>
        </form>
      </Card>

      <Card className="h-fit p-4 sm:p-5">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          Xem trước trong Hộp thư người dùng
        </p>
        <div className="space-y-2 rounded-xl border border-brand-border bg-brand-soft/40 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <Badge tone="brand">Thông báo hệ thống</Badge>
            <span className="text-[10px] text-ink-muted">Vừa xong</span>
          </div>
          <p className="text-sm font-bold text-ink">
            {title.trim() || 'Tiêu đề thông báo sẽ hiển thị tại đây'}
          </p>
          <p className="whitespace-pre-wrap text-xs leading-relaxed text-ink-secondary">
            {message.trim() || 'Nội dung ngắn gọn, rõ ràng giúp người dùng beta nắm bắt thay đổi ngay trên Web và Mobile.'}
          </p>
        </div>
        <div className="mt-4 space-y-1.5 text-[11px] text-ink-muted">
          <p className="flex items-center gap-1.5">
            <Icon name="shield-check" size={13} className="text-safe" forceLucide />
            Mọi lần gửi đều được ghi audit log theo `actor_id`.
          </p>
          <p className="flex items-center gap-1.5">
            <Icon name="info" size={13} forceLucide />
            Không chứa liên kết ngoài chưa kiểm duyệt.
          </p>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận phát thông báo hệ thống"
        description={`Bạn sắp gửi "${title.trim()}" vào Hộp thư của khoảng ${estimatedCount} tài khoản (${AUDIENCE_LABEL[audience]}). Thao tác không thể hoàn tác sau khi gửi.`}
        confirmLabel="Xác nhận gửi"
        loading={sending}
        onConfirm={() => void handleConfirmSend()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
