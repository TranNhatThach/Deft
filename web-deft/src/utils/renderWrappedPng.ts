import type { BudgetPeriodWrappedResponse, WrappedPosterVariant } from '@shared/types';
import { formatCurrency } from '@/utils/format';

export const WRAPPED_VARIANT_META: Record<
  WrappedPosterVariant,
  { label: string; shortLabel: string }
> = {
  'festival-pass': { label: 'Vé Festival Hologram', shortLabel: 'Festival' },
  'collage-zine': { label: 'Tạp chí Collage Zine', shortLabel: 'Zine' },
  'blind-box': { label: 'Vỉ sưu tầm Blind-Box', shortLabel: 'Blind-Box' },
  'cobalt-pulse': { label: 'Cobalt & Acid Lime', shortLabel: 'Cobalt' },
};

export const WRAPPED_VARIANTS: WrappedPosterVariant[] = [
  'festival-pass',
  'collage-zine',
  'blind-box',
  'cobalt-pulse',
];

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function formatPeriodLabel(start: string, end: string): string {
  const s = start.split('-');
  const e = end.split('-');
  if (s.length === 3 && e.length === 3) {
    return `${s[2]}/${s[1]} – ${e[2]}/${e[1]}/${e[0]}`;
  }
  return `${start} – ${end}`;
}

/**
 * Pure Canvas 2D 1080×1920 Story Poster renderer (0 external libs, 0 CORS font taint).
 * Supports all 4 rotating DEFT Wrapped templates + Hide Amounts privacy toggle.
 */
export function renderWrappedStoryDataUrl(
  wrapped: BudgetPeriodWrappedResponse,
  variant: WrappedPosterVariant,
  hideAmounts: boolean,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const W = 1080;
  const H = 1920;
  const topCat = wrapped.top_categories[0];
  const keptPct = Math.round(wrapped.metrics.kept_budget_percent);
  const periodLabel = formatPeriodLabel(wrapped.period.start_date, wrapped.period.end_date);
  const heroValue = hideAmounts
    ? `${keptPct}%`
    : wrapped.metrics.net_saved >= 0
      ? `${keptPct}%`
      : `${Math.round(wrapped.metrics.percent_used)}%`;
  const spentLabel = hideAmounts
    ? '••••••'
    : formatCurrency(wrapped.metrics.total_spent, wrapped.currency);

  if (variant === 'collage-zine') {
    ctx.fillStyle = '#1434FF';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(9,13,22,0.22)';
    for (let x = 10; x < W; x += 22) {
      for (let y = 10; y < H; y += 22) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#FF3E9D';
    ctx.beginPath();
    ctx.arc(W - 80, 130, 260, 0, Math.PI * 2);
    ctx.fill();

    // Tilted white tape badge
    ctx.save();
    ctx.translate(72, 92);
    ctx.rotate(-0.04);
    ctx.fillStyle = '#090D16';
    ctx.fillRect(10, 10, 420, 68);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 420, 68);
    ctx.fillStyle = '#090D16';
    ctx.font = '700 28px monospace';
    ctx.fillText(`DEFT ZINE · ${periodLabel.slice(-7)}`, 24, 44);
    ctx.restore();

    // Torn hero paper
    ctx.save();
    ctx.translate(W / 2, 560);
    ctx.rotate(0.025);
    ctx.fillStyle = '#090D16';
    ctx.fillRect(-380 + 18, -190 + 18, 760, 380);
    ctx.fillStyle = '#FDFCF7';
    ctx.fillRect(-380, -190, 760, 380);
    ctx.strokeStyle = '#D4FF00';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.ellipse(0, 0, 310, 155, -0.05, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#090D16';
    ctx.font = '900 230px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(heroValue, 0, 76);
    ctx.restore();

    // Persona strip
    ctx.save();
    ctx.translate(W / 2, 860);
    ctx.rotate(-0.03);
    ctx.fillStyle = '#FF3E9D';
    ctx.fillRect(-400 + 14, -52 + 14, 800, 104);
    ctx.fillStyle = '#090D16';
    ctx.fillRect(-400, -52, 800, 104);
    ctx.fillStyle = '#D4FF00';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(wrapped.copy.persona_title.toUpperCase(), 0, 16);
    ctx.restore();

    const strips = [
      { left: `TOP 1 · ${topCat?.name ?? 'Chưa có'}`, right: `${Math.round(topCat?.share_percent ?? 0)}%`, bg: '#FFFFFF', accent: '#FF3E9D', rot: -0.018 },
      { left: 'CHUỖI GHI CHÉP', right: `${wrapped.metrics.streak_days} NGÀY`, bg: '#D4FF00', accent: null, rot: 0.016 },
      { left: hideAmounts ? 'SỐ GIAO DỊCH' : 'TỔNG CHI', right: hideAmounts ? `${wrapped.metrics.transaction_count} GD` : spentLabel, bg: '#FFFFFF', accent: '#22D3EE', rot: -0.014 },
    ];
    strips.forEach((s, idx) => {
      ctx.save();
      ctx.translate(W / 2, 1090 + idx * 145);
      ctx.rotate(s.rot);
      ctx.fillStyle = '#090D16';
      ctx.fillRect(-440 + 12, -50 + 12, 880, 100);
      ctx.fillStyle = s.bg;
      ctx.fillRect(-440, -50, 880, 100);
      if (s.accent) {
        ctx.fillStyle = s.accent;
        ctx.fillRect(-440, -50, 22, 100);
      }
      ctx.fillStyle = '#090D16';
      ctx.font = '800 34px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(s.left, -390, 12);
      ctx.textAlign = 'right';
      ctx.fillText(s.right, 405, 12);
      ctx.restore();
    });

    // Comfort note
    ctx.fillStyle = '#FFE600';
    drawRoundedRect(ctx, 84, 1525, W - 168, 220, 16);
    ctx.fill();
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#090D16';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    wrapText(ctx, wrapped.copy.comfort_note, W - 240, 3).forEach((ln, i) => {
      ctx.fillText(ln, W / 2, 1600 + i * 44);
    });

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 24px monospace';
    ctx.fillText('DEFT · deft-finance-web.netlify.app', W / 2, 1848);
    return canvas.toDataURL('image/png');
  }

  if (variant === 'blind-box') {
    // Checkerboard frame
    ctx.fillStyle = '#FFF6E6';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1B3BFF';
    for (let x = 0; x < W; x += 64) {
      for (let y = 0; y < H; y += 64) {
        if (((x + y) / 64) % 2 === 0) ctx.fillRect(x, y, 64, 64);
      }
    }

    drawRoundedRect(ctx, 72, 80, W - 144, H - 160, 56);
    ctx.fillStyle = '#0B0F1E';
    ctx.save();
    ctx.translate(16, 20);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#0B0F1E';
    ctx.stroke();

    // Hang tab
    drawRoundedRect(ctx, W / 2 - 96, 128, 192, 44, 22);
    ctx.fillStyle = '#1B3BFF';
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0B0F1E';
    ctx.font = '900 32px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`DEFT · ${periodLabel.slice(-7)}`, 132, 260);

    // Holo RANK badge
    ctx.save();
    ctx.translate(W - 220, 245);
    ctx.rotate(0.08);
    const hg = ctx.createLinearGradient(-95, -36, 95, 36);
    hg.addColorStop(0, '#FF79C6');
    hg.addColorStop(0.5, '#F9FF4F');
    hg.addColorStop(1, '#4EF2FF');
    drawRoundedRect(ctx, -95, -36, 190, 72, 36);
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0B0F1E';
    ctx.stroke();
    ctx.fillStyle = '#0B0F1E';
    ctx.font = '900 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`RANK: ${wrapped.rank}`, 0, 10);
    ctx.restore();

    const bubbles = [
      { x: 132, y: 340, val: `${Math.round(topCat?.share_percent ?? 0)}%`, lbl: topCat?.name ?? 'Top 1', bg: '#FFE0D4' },
      { x: 560, y: 340, val: String(wrapped.metrics.transaction_count), lbl: 'Giao dịch', bg: '#DEFF6B' },
      { x: 132, y: 630, val: String(wrapped.metrics.streak_days), lbl: 'Ngày streak', bg: '#B5F6FF' },
      { x: 560, y: 630, val: wrapped.top_goal ? `${Math.round(wrapped.top_goal.progress_percent)}%` : `${wrapped.metrics.no_spend_days}`, lbl: wrapped.top_goal ? wrapped.top_goal.name.slice(0, 12) : 'No-Spend', bg: '#FFC5E3' },
    ];
    for (const b of bubbles) {
      drawRoundedRect(ctx, b.x, b.y, 388, 250, 44);
      ctx.fillStyle = '#0B0F1E';
      ctx.save();
      ctx.translate(0, 14);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = b.bg;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0B0F1E';
      ctx.stroke();
      ctx.fillStyle = '#0B0F1E';
      ctx.font = '900 84px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.val, b.x + 194, b.y + 132);
      ctx.font = '700 24px monospace';
      ctx.fillText(b.lbl.toUpperCase(), b.x + 194, b.y + 196);
    }

    // Centerpiece black box
    drawRoundedRect(ctx, 132, 955, W - 264, 340, 42);
    ctx.fillStyle = '#0B0F1E';
    ctx.fill();
    ctx.fillStyle = '#D8FF00';
    ctx.font = '900 180px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(heroValue, W / 2, 1135);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(wrapped.copy.persona_title.toUpperCase(), W / 2, 1235);

    ctx.fillStyle = '#0B0F1E';
    ctx.font = '600 32px system-ui, sans-serif';
    wrapText(ctx, wrapped.copy.comfort_note, W - 300, 4).forEach((ln, i) => {
      ctx.fillText(ln, W / 2, 1405 + i * 50);
    });

    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = '#0B0F1E';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(132, 1690);
    ctx.lineTo(W - 132, 1690);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '700 24px monospace';
    ctx.fillText('EDITION 2026 · deft-finance-web.netlify.app', W / 2, 1755);
    return canvas.toDataURL('image/png');
  }

  // Shared dark canvas for festival-pass & cobalt-pulse
  ctx.fillStyle = variant === 'cobalt-pulse' ? '#0B1437' : '#090D16';
  ctx.fillRect(0, 0, W, H);

  if (variant === 'festival-pass') {
    const holo = ctx.createLinearGradient(0, 260, W, 1420);
    holo.addColorStop(0, 'rgba(216,255,0,0.22)');
    holo.addColorStop(0.35, 'rgba(34,211,238,0.22)');
    holo.addColorStop(0.68, 'rgba(255,88,166,0.22)');
    holo.addColorStop(1, 'rgba(47,111,237,0.18)');
    ctx.fillStyle = holo;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 14]);
    ctx.beginPath();
    ctx.moveTo(64, 1560);
    ctx.lineTo(W - 64, 1560);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#0F172A';
    ctx.beginPath(); ctx.arc(0, 1560, 34, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W, 1560, 34, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#2F6FED';
    ctx.beginPath(); ctx.arc(W - 80, 420, 310, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FF5C35';
    ctx.beginPath(); ctx.arc(100, 1180, 220, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#B8FF3C';
    ctx.beginPath(); ctx.arc(W - 140, 1320, 140, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = '#D8FF00';
  ctx.font = '700 28px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`DEFT WRAPPED · ${periodLabel}`, 80, 128);

  drawRoundedRect(ctx, W - 265, 86, 185, 62, 31);
  ctx.fillStyle = '#D8FF00';
  ctx.fill();
  ctx.fillStyle = '#090D16';
  ctx.font = '800 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`RANK ${wrapped.rank}`, W - 172, 126);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 240px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(heroValue, W / 2, 560);

  ctx.fillStyle = '#D8FF00';
  ctx.font = '900 62px system-ui, sans-serif';
  wrapText(ctx, wrapped.copy.persona_title.toUpperCase(), W - 160, 2).forEach((ln, i) => {
    ctx.fillText(ln, W / 2, 680 + i * 74);
  });

  ctx.fillStyle = 'rgba(248,250,252,0.88)';
  ctx.font = '500 34px system-ui, sans-serif';
  wrapText(ctx, wrapped.copy.comfort_note, W - 180, 4).forEach((ln, i) => {
    ctx.fillText(ln, W / 2, 860 + i * 50);
  });

  const rows = [
    { k: `Top 1 · ${topCat?.name ?? 'Chưa có'}`, v: `${Math.round(topCat?.share_percent ?? 0)}%` },
    { k: 'Chuỗi ghi chép', v: `${wrapped.metrics.streak_days} ngày` },
    { k: hideAmounts ? 'Ngày No-Spend' : 'Tổng chi tiêu', v: hideAmounts ? `${wrapped.metrics.no_spend_days} ngày` : spentLabel },
  ];
  rows.forEach((r, idx) => {
    const y = 1130 + idx * 124;
    drawRoundedRect(ctx, 84, y, W - 168, 96, 48);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 34px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(r.k, 134, y + 60);
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(r.v, W - 134, y + 60);
  });

  ctx.fillStyle = '#D8FF00';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  wrapText(ctx, wrapped.copy.next_challenge, W - 180, 2).forEach((ln, i) => {
    ctx.fillText(ln, W / 2, 1665 + i * 44);
  });

  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = '600 24px monospace';
  ctx.fillText('DEFT · deft-finance-web.netlify.app', W / 2, 1848);

  return canvas.toDataURL('image/png');
}
