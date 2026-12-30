import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { BudgetPeriodWrappedResponse, WrappedPosterVariant } from '@shared/types';
import { budgetPeriodsApi } from '@/api/services';
import { useToast } from '@/contexts/ToastContext';
import { extractApiError, formatCurrency, getPeriodRangeLabel } from '@/utils/format';
import {
  WRAPPED_VARIANTS,
  WRAPPED_VARIANT_META,
  renderWrappedStoryDataUrl,
} from '@/utils/renderWrappedPng';
import { Icon } from '@/components/Icon';
import { Badge, Button } from '@/components/ui';
import { useFocusTrap } from '@/hooks/useFocusTrap';

interface WrappedModalProps {
  open: boolean;
  periodId: string | null;
  initialVariant?: WrappedPosterVariant;
  onClose: () => void;
}

const SLIDE_COUNT = 5;

const VARIANT_BG_CLASS: Record<WrappedPosterVariant, string> = {
  'festival-pass': 'bg-[#090D16] text-white',
  'collage-zine': 'bg-[#1434FF] text-white',
  'blind-box': 'bg-[#FFF6E6] text-[#0B0F1E]',
  'cobalt-pulse': 'bg-[#0B1437] text-white',
};

export const WrappedModal: React.FC<WrappedModalProps> = ({
  open,
  periodId,
  initialVariant,
  onClose,
}) => {
  const { showToast } = useToast();
  const [data, setData] = useState<BudgetPeriodWrappedResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [slide, setSlide] = useState<number>(0);
  const [variant, setVariant] = useState<WrappedPosterVariant>(initialVariant ?? 'festival-pass');
  const [hideAmounts, setHideAmounts] = useState<boolean>(false);
  const panelRef = useFocusTrap<HTMLDivElement>(open);

  const loadWrapped = useCallback(async (id: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await budgetPeriodsApi.getWrapped(id);
      setData(res);
      setVariant(initialVariant ?? res.recommended_variant);
      setSlide(0);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải báo cáo Wrapped.'));
    } finally {
      setLoading(false);
    }
  }, [initialVariant]);

  useEffect(() => {
    if (open && periodId) {
      if (initialVariant) {
        setVariant(initialVariant);
      }
      void loadWrapped(periodId);
    }
  }, [open, periodId, initialVariant, loadWrapped]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1));
      if (e.key === 'ArrowLeft') setSlide((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isLight = variant === 'blind-box';
  const money = (amount: number) =>
    hideAmounts ? '••••••' : formatCurrency(amount, data?.currency ?? 'VND');

  const handleDownloadPng = () => {
    if (!data) return;
    const url = renderWrappedStoryDataUrl(data, variant, hideAmounts);
    if (!url) {
      showToast({ variant: 'error', title: 'Trình duyệt không hỗ trợ xuất ảnh Canvas.' });
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = `deft-wrapped-${data.period.start_date}-${variant}.png`;
    a.click();
    showToast({
      variant: 'success',
      title: 'Đã tải ảnh Story 1080×1920',
      description: `Mẫu: ${WRAPPED_VARIANT_META[variant].label}${hideAmounts ? ' (đã ẩn số tiền)' : ''}`,
    });
  };

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="DEFT Wrapped Story"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={panelRef} className="flex w-full max-w-[420px] flex-col gap-3">
        {/* Top Controls outside story card */}
        <div className="flex items-center justify-between gap-2 text-white">
          <div className="flex flex-wrap items-center gap-1">
            {WRAPPED_VARIANTS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVariant(v)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  variant === v
                    ? 'bg-[#D8FF00] text-[#090D16]'
                    : 'bg-white/10 text-white/80 hover:bg-white/20'
                }`}
              >
                {WRAPPED_VARIANT_META[v].shortLabel}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng DEFT Wrapped"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <Icon name="x" size={16} forceLucide />
          </button>
        </div>

        {/* 9:16 Story Frame */}
        <div
          className={`relative flex min-h-[540px] flex-col justify-between overflow-hidden rounded-3xl p-6 shadow-2xl ${
            isLight ? 'border-4 border-[#0B0F1E]' : 'border border-white/15'
          } ${VARIANT_BG_CLASS[variant]}`}
        >
          {/* Decorative style accents */}
          {variant === 'festival-pass' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                background:
                  'linear-gradient(135deg, #D8FF00 0%, #22D3EE 40%, #FF58A6 75%, transparent 100%)',
              }}
            />
          )}
          {variant === 'collage-zine' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-[#FF3E9D] opacity-75"
            />
          )}
          {variant === 'cobalt-pulse' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -right-10 h-52 w-52 rounded-full bg-[#FF5C35] opacity-80"
            />
          )}
          {variant === 'blind-box' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-16 opacity-20"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #1B3BFF 25%, transparent 25%), linear-gradient(-45deg, #1B3BFF 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1B3BFF 75%), linear-gradient(-45deg, transparent 75%, #1B3BFF 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0',
              }}
            />
          )}

          {/* Progress Bars */}
          <div className="relative z-10 space-y-3">
            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Đi tới slide ${i + 1}`}
                  onClick={() => setSlide(i)}
                  className={`h-1 rounded-full transition-all ${
                    i <= slide
                      ? isLight
                        ? 'bg-[#0B0F1E]'
                        : 'bg-[#D8FF00]'
                      : isLight
                        ? 'bg-[#0B0F1E]/20'
                        : 'bg-white/25'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono font-bold tracking-wider">
              <span className="opacity-85">
                DEFT WRAPPED{' '}
                {data ? `· ${getPeriodRangeLabel(data.period.start_date, data.period.end_date)}` : ''}
              </span>
              {data && (
                <span className="rounded-full bg-[#D8FF00] px-2.5 py-0.5 text-[#090D16]">
                  RANK {data.rank}
                </span>
              )}
            </div>
          </div>

          {/* Slide Body */}
          <div className="relative z-10 my-6 flex-1 flex flex-col justify-center">
            {loading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <Icon name="loader-2" size={28} className="animate-spin" forceLucide />
                <p className="text-xs font-medium opacity-80">
                  Đang gói dữ liệu &amp; viết lời nhắn cho bạn...
                </p>
              </div>
            ) : error ? (
              <div className="space-y-3 rounded-2xl border border-exceeded/40 bg-exceeded/10 p-4 text-center">
                <p className="text-xs font-medium">{error}</p>
                {periodId && (
                  <Button variant="secondary" size="sm" onClick={() => void loadWrapped(periodId)}>
                    Thử lại
                  </Button>
                )}
              </div>
            ) : data ? (
              <>
                {slide === 0 && (
                  <div className="space-y-4 text-center">
                    <p className="font-mono text-xs uppercase tracking-[0.2em] opacity-75">
                      Báo cáo kỳ này đã sẵn sàng
                    </p>
                    <p
                      className={`text-7xl font-black tracking-tighter tabular-nums ${
                        isLight ? 'text-[#1B3BFF]' : 'text-[#D8FF00]'
                      }`}
                    >
                      {data.metrics.transaction_count}
                    </p>
                    <p className="text-lg font-extrabold">giao dịch được ghi lại</p>
                    <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-current/25 px-4 py-1.5 text-xs font-bold tabular-nums">
                      <Icon name="zap" size={14} forceLucide />
                      Chuỗi ghi chép dài nhất: {data.metrics.streak_days} ngày
                    </div>
                  </div>
                )}

                {slide === 1 && (
                  <div className="space-y-4">
                    <p className="font-mono text-[11px] uppercase tracking-widest opacity-75">
                      Dòng tiền &amp; sức bền ví
                    </p>
                    <p className="text-6xl font-black tracking-tighter tabular-nums">
                      {Math.round(data.metrics.kept_budget_percent)}%
                    </p>
                    <p className="text-sm font-semibold opacity-90">
                      {data.metrics.percent_used > 100
                        ? `Bạn đã vượt ${Math.round(data.metrics.percent_used - 100)}% hạn mức — đừng lo, sang slide 4 nhé!`
                        : 'phần hạn mức ngân sách bạn đã giữ vững.'}
                    </p>
                    <div className="space-y-2 pt-2 text-xs">
                      <div className="flex justify-between rounded-xl border border-current/20 bg-current/5 px-3.5 py-2.5">
                        <span>Tổng chi</span>
                        <strong className="tabular-nums">{money(data.metrics.total_spent)}</strong>
                      </div>
                      <div className="flex justify-between rounded-xl border border-current/20 bg-current/5 px-3.5 py-2.5">
                        <span>Tổng thu</span>
                        <strong className="tabular-nums">{money(data.metrics.total_income)}</strong>
                      </div>
                      <div className="flex justify-between rounded-xl border border-current/20 bg-current/5 px-3.5 py-2.5">
                        <span>Chênh lệch ròng</span>
                        <strong className="tabular-nums">{money(data.metrics.net_saved)}</strong>
                      </div>
                    </div>
                  </div>
                )}

                {slide === 2 && (
                  <div className="space-y-4">
                    <p className="font-mono text-[11px] uppercase tracking-widest opacity-75">
                      Nhịp chi &amp; danh mục chân ái
                    </p>
                    {data.top_categories.length === 0 ? (
                      <p className="text-sm opacity-80">Chưa có khoản chi nào trong kỳ này.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {data.top_categories.map((cat, idx) => (
                          <div
                            key={cat.category_id}
                            className="space-y-1 rounded-xl border border-current/20 bg-current/5 px-3.5 py-2.5"
                          >
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span>
                                0{idx + 1} · {cat.name}
                              </span>
                              <span className="tabular-nums">{cat.share_percent}%</span>
                            </div>
                            <p className="text-[11px] opacity-75 tabular-nums">{money(cat.amount)}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl border border-current/20 bg-current/5 p-3">
                        <p className="text-[10px] opacity-75">Ngày No-Spend</p>
                        <p className="mt-0.5 text-xl font-black tabular-nums">
                          {data.metrics.no_spend_days} ngày
                        </p>
                      </div>
                      <div className="rounded-xl border border-current/20 bg-current/5 p-3">
                        <p className="text-[10px] opacity-75">Cuối tuần / Ngày thường</p>
                        <p className="mt-0.5 text-xl font-black tabular-nums">
                          {data.metrics.weekend_vs_weekday_ratio}×
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {slide === 3 && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={data.copy.source === 'ai' ? 'brand' : 'safe'}>
                        {data.copy.source === 'ai' ? 'Gợi ý bởi AI' : 'Tự động tổng hợp'}
                      </Badge>
                      <Badge tone="neutral">
                        {data.copy.tone === 'gentle'
                          ? 'An ủi dịu dàng'
                          : data.copy.tone === 'encouraging'
                            ? 'Cổ vũ năng lượng'
                            : 'Vui tươi'}
                      </Badge>
                    </div>
                    <h3
                      className={`text-3xl font-black leading-tight tracking-tight ${
                        isLight ? 'text-[#0B0F1E]' : 'text-[#D8FF00]'
                      }`}
                    >
                      {data.copy.persona_title}
                    </h3>
                    <p className="text-xs font-semibold opacity-90">{data.copy.persona_tagline}</p>
                    <div className="rounded-2xl border border-current/25 bg-current/10 p-4">
                      <p className="text-sm leading-relaxed font-medium">
                        “{data.copy.comfort_note}”
                      </p>
                    </div>
                    <p className="text-xs opacity-80">{data.copy.fun_insight}</p>
                  </div>
                )}

                {slide === 4 && (
                  <div className="space-y-4 text-center">
                    <p className="font-mono text-[11px] uppercase tracking-widest opacity-75">
                      Thử thách kỳ tới &amp; chia sẻ
                    </p>
                    <div className="rounded-2xl border-2 border-current/30 bg-current/10 p-4">
                      <p className="text-sm font-bold leading-relaxed">
                        {data.copy.next_challenge}
                      </p>
                    </div>
                    {data.top_goal && (
                      <div className="rounded-xl border border-current/20 bg-current/5 px-3.5 py-2.5 text-left text-xs">
                        <div className="flex justify-between font-bold">
                          <span>Mục tiêu gần nhất: {data.top_goal.name}</span>
                          <span className="tabular-nums">{data.top_goal.progress_percent}%</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-current/20">
                          <div
                            className={`h-full rounded-full ${isLight ? 'bg-[#1B3BFF]' : 'bg-[#D8FF00]'}`}
                            style={{ width: `${data.top_goal.progress_percent}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="flex flex-col gap-2 pt-2">
                      <label className="mx-auto inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={hideAmounts}
                          onChange={(e) => setHideAmounts(e.target.checked)}
                          className={`h-4 w-4 ${isLight ? 'accent-[#1B3BFF]' : 'accent-[#D8FF00]'}`}
                        />
                        <span>Ẩn số tiền thật khi tải ảnh share</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleDownloadPng}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#D8FF00] px-5 text-sm font-black text-[#090D16] shadow-md transition-transform hover:scale-[1.01]"
                      >
                        <Icon name="download" size={16} forceLucide />
                        Tải ảnh Story PNG (1080×1920)
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Slide Navigation Footer */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={slide === 0}
              onClick={() => setSlide((s) => Math.max(0, s - 1))}
              aria-label="Slide trước"
              className="flex h-9 items-center gap-1 rounded-xl border border-current/25 px-3 text-xs font-bold disabled:opacity-35"
            >
              <Icon name="chevron-left" size={15} forceLucide />
              Trước
            </button>
            <span className="font-mono text-[11px] font-bold opacity-75 tabular-nums">
              {slide + 1} / {SLIDE_COUNT}
            </span>
            <button
              type="button"
              disabled={slide === SLIDE_COUNT - 1}
              onClick={() => setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1))}
              aria-label="Slide tiếp theo"
              className="flex h-9 items-center gap-1 rounded-xl border border-current/25 px-3 text-xs font-bold disabled:opacity-35"
            >
              Sau
              <Icon name="chevron-right" size={15} forceLucide />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
