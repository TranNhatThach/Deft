import React, { useCallback, useEffect, useState } from 'react';
import type {
  CreateFeedbackResponse,
  Feedback,
  FeedbackCategory,
  FeedbackStatus,
} from '@shared/types';
import { feedbackApi } from '@/api/services';
import { useToast } from '@/contexts/ToastContext';
import { extractApiError, formatDate } from '@/utils/format';
import { Icon } from './Icon';
import { Badge, Button, Textarea } from './ui';
import { useFocusTrap } from '@/hooks/useFocusTrap';

interface FeedbackModalProps {
  open: boolean;
  currentPath: string;
  onClose: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: FeedbackCategory; label: string; icon: string }> = [
  { value: 'bug', label: 'Báo lỗi', icon: 'alert-circle' },
  { value: 'ux', label: 'Giao diện / UX', icon: 'sparkles' },
  { value: 'feature', label: 'Đề xuất mới', icon: 'plus' },
  { value: 'other', label: 'Khác', icon: 'message-square-plus' },
];

const STATUS_META: Record<FeedbackStatus, { label: string; tone: 'neutral' | 'brand' | 'safe' | 'warning' }> = {
  open: { label: 'Đã tiếp nhận', tone: 'brand' },
  triaged: { label: 'Đang kiểm tra', tone: 'warning' },
  resolved: { label: 'Đã xử lý', tone: 'safe' },
  dismissed: { label: 'Đã đóng', tone: 'neutral' },
};

const CATEGORY_LABEL: Record<FeedbackCategory, string> = {
  bug: 'Báo lỗi',
  ux: 'Giao diện / UX',
  feature: 'Đề xuất mới',
  other: 'Khác',
};

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ open, currentPath, onClose }) => {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'send' | 'mine'>('send');
  const [category, setCategory] = useState<FeedbackCategory>('bug');
  const [message, setMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const [items, setItems] = useState<Feedback[]>([]);
  const [loadingMine, setLoadingMine] = useState<boolean>(false);
  const [mineError, setMineError] = useState<string>('');
  const panelRef = useFocusTrap<HTMLDivElement>(open);

  const loadMine = useCallback(async () => {
    setLoadingMine(true);
    setMineError('');
    try {
      const res = await feedbackApi.listMine({ page: 1, limit: 10 });
      setItems(res.data);
    } catch (err) {
      setMineError(extractApiError(err, 'Không tải được lịch sử góp ý.'));
    } finally {
      setLoadingMine(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && tab === 'mine') {
      void loadMine();
    }
  }, [open, tab, loadMine]);

  if (!open) return null;

  const trimmed = message.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (trimmed.length < 5) {
      setError('Vui lòng mô tả ít nhất 5 ký tự để tụi mình kiểm tra được chính xác.');
      return;
    }

    setSubmitting(true);
    try {
      const res: CreateFeedbackResponse = await feedbackApi.create({
        category,
        message: trimmed,
        page_path: currentPath,
        app_platform: 'web',
      });
      setMessage('');
      setItems((prev) => [res.feedback, ...prev.slice(0, 9)]);
      showToast({
        variant: 'success',
        title: 'Đã gửi góp ý',
        description: res.notified
          ? 'Cảm ơn bạn! Đội ngũ đã nhận được thông báo để kiểm tra.'
          : 'Cảm ơn bạn! Góp ý đã được lưu vào hệ thống.',
      });
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Không thể gửi góp ý. Vui lòng thử lại.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={panelRef} className="sheet-elevated flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-hairline bg-surface">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
              <Icon name="message-square-plus" size={16} forceLucide />
            </span>
            <div>
              <h2 id="feedback-modal-title" className="text-sm font-bold text-ink">
                Góp ý &amp; Báo lỗi
              </h2>
              <p className="text-[11px] text-ink-muted">
                Gửi trực tiếp cho đội ngũ phát triển DEFT
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp góp ý"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <Icon name="x" size={16} forceLucide />
          </button>
        </div>

        <div className="border-b border-hairline px-5 py-2.5">
          <div
            role="tablist"
            aria-label="Chế độ góp ý"
            className="grid grid-cols-2 gap-1 rounded-xl border border-hairline bg-subtle p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'send'}
              onClick={() => setTab('send')}
              className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'send'
                  ? 'bg-surface text-brand-text shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Gửi mới
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'mine'}
              onClick={() => setTab('mine')}
              className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'mine'
                  ? 'bg-surface text-brand-text shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Đã gửi
            </button>
          </div>
        </div>

        {tab === 'send' ? (
          <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-5" noValidate>
            <div>
              <p className="mb-2 text-xs font-semibold text-ink-secondary">Phân loại</p>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORY_OPTIONS.map((opt) => {
                  const active = category === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategory(opt.value)}
                      className={`flex h-9 items-center gap-2 rounded-xl border px-3 text-xs transition-colors ${
                        active
                          ? 'border-brand bg-brand-soft font-semibold text-brand-text'
                          : 'border-hairline bg-subtle/40 font-medium text-ink-secondary hover:bg-subtle hover:text-ink'
                      }`}
                    >
                      <Icon name={opt.icon} size={14} forceLucide />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <Textarea
                id="feedback-message"
                label="Nội dung chi tiết"
                rows={4}
                maxLength={2000}
                required
                disabled={submitting}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setError('');
                }}
                placeholder={
                  category === 'bug'
                    ? 'Mô tả thao tác bạn vừa làm và lỗi xảy ra...'
                    : 'Chia sẻ ý kiến hoặc đề xuất cải thiện...'
                }
              />
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                <span>Đính kèm trang <code className="font-mono">{currentPath}</code> (nền tảng: web) để dễ tái hiện lỗi.</span>
                <span className="shrink-0 tabular-nums">{message.length}/2000</span>
              </div>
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

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
                Hủy
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                leftIcon="check"
                loading={submitting}
              >
                {submitting ? 'Đang gửi...' : 'Gửi góp ý'}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
            {loadingMine ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-ink-muted">
                <Icon name="loader-2" size={15} className="animate-spin" forceLucide />
                <span>Đang tải danh sách...</span>
              </div>
            ) : mineError ? (
              <div role="alert" className="rounded-xl border border-exceeded/30 bg-exceeded/5 p-3 text-xs text-exceeded">
                {mineError}
              </div>
            ) : items.length === 0 ? (
              <p className="py-8 text-center text-xs text-ink-muted">
                Bạn chưa gửi góp ý nào.
              </p>
            ) : (
              items.map((item) => {
                const statusMeta = STATUS_META[item.status] ?? STATUS_META.open;
                return (
                  <div
                    key={item.id}
                    className="space-y-1.5 rounded-xl border border-hairline bg-subtle/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-ink">
                        {CATEGORY_LABEL[item.category] ?? item.category}
                      </span>
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    </div>
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-ink-secondary">
                      {item.message}
                    </p>
                    <p className="text-[10px] text-ink-muted tabular-nums">
                      {formatDate(item.created_at)}
                      {item.page_path ? ` · ${item.page_path}` : ''}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
