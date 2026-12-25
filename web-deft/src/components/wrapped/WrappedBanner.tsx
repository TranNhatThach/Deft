import React, { useEffect, useState } from 'react';
import type { WrappedPosterVariant } from '@shared/types';
import { Icon } from '@/components/Icon';
import { WRAPPED_VARIANTS } from '@/utils/renderWrappedPng';

interface WrappedBannerProps {
  periodLabel: string;
  percentUsed?: number;
  transactionCount?: number;
  initialVariant?: WrappedPosterVariant;
  onOpen: (variant: WrappedPosterVariant) => void;
}

/**
 * Rotating high-energy Wrapped launch banner (Festival Pass / Collage Zine / Blind-Box / Cobalt Pulse).
 * Cycles gently through original DEFT visual styles so returning users always see a fresh card.
 */
export const WrappedBanner: React.FC<WrappedBannerProps> = ({
  periodLabel,
  percentUsed = 0,
  transactionCount,
  initialVariant,
  onOpen,
}) => {
  const [idx, setIdx] = useState<number>(() => {
    const start = initialVariant ? WRAPPED_VARIANTS.indexOf(initialVariant) : 0;
    return start >= 0 ? start : 0;
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % WRAPPED_VARIANTS.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, []);

  const variant = WRAPPED_VARIANTS[idx];
  const keptPct = Math.max(0, Math.round(100 - percentUsed));

  const handleCycle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIdx((prev) => (prev + 1) % WRAPPED_VARIANTS.length);
  };

  if (variant === 'collage-zine') {
    return (
      <div className="relative overflow-hidden rounded-2xl border-2 border-slate-950 bg-[#1434FF] p-5 text-white shadow-[6px_6px_0_#090D16] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-14 h-52 w-52 rounded-full bg-[#FF3E9D] opacity-80"
        />
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <span className="inline-block -rotate-1 bg-white px-2.5 py-1 font-mono text-[10px] font-bold tracking-widest text-slate-950 shadow-[3px_3px_0_#090D16]">
              DEFT ZINE · {periodLabel}
            </span>
            <h3 className="text-xl font-black tracking-tight sm:text-2xl">
              Nhịp tiêu kỳ này của bạn có gì vui?
            </h3>
            <p className="text-xs font-medium text-white/90 tabular-nums">
              {transactionCount !== undefined ? `${transactionCount} giao dịch · ` : ''}
              Giữ được {keptPct}% hạn mức · Kèm lời nhắn cổ vũ từ AI
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCycle}
              aria-label="Đổi mẫu banner"
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-950 bg-white text-slate-950 shadow-[3px_3px_0_#090D16] transition-transform hover:-translate-y-0.5"
            >
              <Icon name="refresh-cw" size={15} forceLucide />
            </button>
            <button
              type="button"
              onClick={() => onOpen(variant)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-slate-950 bg-[#D4FF00] px-4 text-xs font-black text-slate-950 shadow-[4px_4px_0_#090D16] transition-transform hover:-translate-y-0.5"
            >
              <span>Mở Zine</span>
              <Icon name="arrow-right" size={14} forceLucide />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'blind-box') {
    return (
      <div className="relative overflow-hidden rounded-2xl border-2 border-slate-950 bg-[#FFFDF7] p-5 text-slate-950 shadow-[6px_6px_0_#090D16] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-40 opacity-15 sm:block"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #1B3BFF 25%, transparent 25%), linear-gradient(-45deg, #1B3BFF 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1B3BFF 75%), linear-gradient(-45deg, transparent 75%, #1B3BFF 75%)',
            backgroundSize: '24px 24px',
            backgroundPosition: '0 0, 0 12px, 12px -12px, -12px 0',
          }}
        />
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#1B3BFF]">
                DEFT · BLIND-BOX {periodLabel}
              </span>
              <span className="rounded-full border-2 border-slate-950 bg-gradient-to-r from-[#FF79C6] via-[#F9FF4F] to-[#4EF2FF] px-2 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                COLLECTIBLE
              </span>
            </div>
            <h3 className="text-xl font-black tracking-tight sm:text-2xl">
              Mở hộp tổng kết &amp; xem hạng kỳ này
            </h3>
            <p className="text-xs text-slate-700 tabular-nums">
              {transactionCount !== undefined ? `${transactionCount} giao dịch · ` : ''}
              4 mẫu poster 9:16 có công tắc ẩn số tiền khi share.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCycle}
              aria-label="Đổi mẫu banner"
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-950 bg-[#DEFF6B] text-slate-950 shadow-[3px_3px_0_#090D16] transition-transform hover:-translate-y-0.5"
            >
              <Icon name="refresh-cw" size={15} forceLucide />
            </button>
            <button
              type="button"
              onClick={() => onOpen(variant)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-slate-950 bg-[#0B0F1E] px-4 text-xs font-black text-[#D8FF00] shadow-[4px_4px_0_#1B3BFF] transition-transform hover:-translate-y-0.5"
            >
              <span>Khui hộp</span>
              <Icon name="sparkles" size={14} forceLucide />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Default: Holographic Festival Pass (or Cobalt Pulse variant)
  const isCobalt = variant === 'cobalt-pulse';
  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-2xl text-white shadow-lg sm:flex-row ${
        isCobalt ? 'bg-[#0B1437]' : 'bg-[#090D16]'
      }`}
    >
      {/* Subtle diagonal hologram sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/3 right-1/4 opacity-25 blur-[2px]"
        style={{
          background: isCobalt
            ? 'radial-gradient(circle at 70% 50%, #2F6FED, #FF5C35 55%, transparent 75%)'
            : 'linear-gradient(115deg, transparent 0%, #D8FF00 22%, #22D3EE 46%, #FF58A6 68%, transparent 90%)',
        }}
      />

      {/* Main Ticket Body */}
      <div className="relative z-10 flex flex-1 flex-col justify-between gap-2 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#D8FF00]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D8FF00]" />
          <span>{isCobalt ? 'DEFT WRAPPED · PULSE' : 'ADMIT ONE · DEFT WRAPPED'} · {periodLabel}</span>
        </div>
        <h3 className="text-xl font-black tracking-tight sm:text-2xl">
          Mở khóa báo cáo chi tiêu của bạn
        </h3>
        <p className="font-mono text-xs text-white/75 tabular-nums">
          {transactionCount !== undefined ? `${transactionCount} giao dịch · ` : ''}
          5 slide story + lời an ủi &amp; cổ vũ dành riêng cho bạn
        </p>
      </div>

      {/* Perforated Tear-Off Stub */}
      <div className="relative z-10 flex items-center justify-between gap-3 border-t border-dashed border-white/25 bg-white/[0.04] px-5 py-3.5 sm:w-52 sm:flex-col sm:justify-center sm:border-l sm:border-t-0">
        <div className="flex items-baseline gap-2 sm:flex-col sm:items-center sm:gap-0">
          <span className="hidden font-mono text-[9px] tracking-[0.2em] text-white/50 sm:block">
            GIỮ VỮNG
          </span>
          <span className="bg-gradient-to-br from-white via-[#D8FF00] to-[#38E8FF] bg-clip-text text-3xl font-black tracking-tighter text-transparent tabular-nums sm:text-4xl">
            {keptPct}%
          </span>
        </div>
        <div className="flex items-center gap-1.5 sm:w-full">
          <button
            type="button"
            onClick={handleCycle}
            aria-label="Đổi mẫu banner"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <Icon name="refresh-cw" size={14} forceLucide />
          </button>
          <button
            type="button"
            onClick={() => onOpen(variant)}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#D8FF00] px-3.5 text-xs font-black text-[#090D16] transition-transform hover:scale-[1.02]"
          >
            <span>Xé vé</span>
            <Icon name="arrow-right" size={14} forceLucide />
          </button>
        </div>
      </div>
    </div>
  );
};
