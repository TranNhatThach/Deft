import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import {
  WALLPAPER_ASSETS,
  getThemeStoreMeta,
  type ThemePack,
} from '@/themes';
import { Icon } from '@/components/Icon';
import { MascotIllustration } from '@/components/theme/ThemeMascots';
import { Badge, Button, MoneyAmount } from '@/components/ui';

interface ThemeStoryModalProps {
  open: boolean;
  packs: ThemePack[];
  initialPackId: string | null;
  onClose: () => void;
}

export const ThemeStoryModal: React.FC<ThemeStoryModalProps> = ({
  open,
  packs,
  initialPackId,
  onClose,
}) => {
  const themeCtx = useOptionalTheme();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const initialIndex = useMemo(() => {
    if (!initialPackId) return 0;
    const found = packs.findIndex((p) => p.id === initialPackId);
    return found >= 0 ? found : 0;
  }, [initialPackId, packs]);

  const [currentIndex, setCurrentIndex] = useState<number>(initialIndex);

  useEffect(() => {
    if (open) {
      setCurrentIndex(initialIndex);
    }
  }, [open, initialIndex]);

  const safeIndex = packs.length > 0 ? Math.min(currentIndex, packs.length - 1) : 0;
  const pack = packs[safeIndex] ?? null;

  const goPrev = useCallback(() => {
    if (packs.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + packs.length) % packs.length);
  }, [packs.length]);

  const goNext = useCallback(() => {
    if (packs.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % packs.length);
  }, [packs.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, goPrev, goNext]);

  if (!open || !themeCtx || !pack) return null;

  const { theme, activePack, startPreview } = themeCtx;
  const palette = theme === 'dark' ? pack.dark : pack.light;
  const meta = getThemeStoreMeta(pack);
  const isCurrentActive = activePack.id === pack.id;
  const wallpaperUrl =
    pack.backdrop.type === 'wallpaper' && pack.backdrop.wallpaperKey
      ? WALLPAPER_ASSETS[pack.backdrop.wallpaperKey]
      : null;

  const isSticker = pack.skin.surfaceStyle === 'sticker';
  const isNotebook = pack.skin.surfaceStyle === 'notebook';
  const isGlass = pack.skin.surfaceStyle === 'glass';

  const tierLabel = meta.betaFreeTrial
    ? `${meta.priceLabel} · Dùng thử Beta`
    : meta.priceLabel;

  const handleTryApp = () => {
    startPreview(pack.id);
    onClose();
    showToast({
      variant: 'info',
      title: `Đang xem thử "${pack.name}"`,
      description: 'Kéo xem các trang rồi bấm Áp dụng ở thanh phía dưới.',
    });
  };

  const handleOpenStore = () => {
    onClose();
    navigate('/themes');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xem nhanh giao diện dạng Story"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="relative flex w-full max-w-[440px] items-center justify-center gap-2">
        {/* Previous story button (desktop outside or edge) */}
        {packs.length > 1 && (
          <button
            type="button"
            aria-label="Story trước"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-slate-900/70 text-white transition-colors hover:bg-slate-800 sm:flex"
          >
            <Icon name="chevron-left" size={18} forceLucide />
          </button>
        )}

        {/* Vertical Story Card */}
        <div
          className="relative flex h-[560px] max-h-[88vh] w-full max-w-[390px] flex-col justify-between overflow-hidden rounded-3xl border border-white/20 shadow-2xl"
          style={{ backgroundColor: palette.canvas, color: palette.ink }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Wallpaper or subtle dot background */}
          {wallpaperUrl ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{
                backgroundImage: `url(${wallpaperUrl})`,
                opacity: theme === 'dark' ? 0.36 : 0.92,
              }}
            />
          ) : pack.backdrop.type === 'pattern' ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-70"
              style={{
                backgroundImage: `radial-gradient(${palette.hairline} 1.5px, transparent 1.5px)`,
                backgroundSize: '16px 16px',
              }}
            />
          ) : null}

          {/* Contrast veil */}
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                theme === 'dark'
                  ? 'linear-gradient(180deg, rgba(15,23,42,0.72) 0%, rgba(15,23,42,0.28) 45%, rgba(15,23,42,0.82) 100%)'
                  : 'linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.18) 45%, rgba(255,255,255,0.84) 100%)',
            }}
          />

          {/* Top Segments + Header */}
          <div className="relative z-10 space-y-3 p-4">
            <div className="flex gap-1.5" role="tablist" aria-label="Danh sách Story giao diện">
              {packs.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIndex}
                  aria-label={`Xem Story ${p.name}`}
                  onClick={() => setCurrentIndex(idx)}
                  className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/20 transition-opacity hover:opacity-100 dark:bg-white/25"
                  style={{
                    backgroundColor:
                      idx <= safeIndex ? palette.brandPrimary : 'rgba(100,116,139,0.3)',
                  }}
                />
              ))}
            </div>

            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm"
                  style={{
                    backgroundColor: palette.brandSoft,
                    color: palette.brandText,
                    border: `1px solid ${palette.brandBorder}`,
                  }}
                >
                  <Icon name={pack.icon} size={17} forceLucide />
                </span>
                <div className="min-w-0">
                  <p
                    className="truncate text-sm font-bold"
                    style={{ color: palette.ink }}
                  >
                    {pack.name}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1">
                    <Badge tone={meta.tier === 'free' ? 'safe' : meta.tier === 'limited' ? 'warning' : 'brand'}>
                      {tierLabel}
                    </Badge>
                    {isCurrentActive && <Badge tone="neutral">Đang dùng</Badge>}
                  </div>
                </div>
              </div>

              <button
                type="button"
                aria-label="Đóng Story giao diện"
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface/90 text-ink shadow-sm transition-colors hover:bg-surface"
              >
                <Icon name="x" size={15} forceLucide />
              </button>
            </div>
          </div>

          {/* Center Mini-App Preview Card */}
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5">
            {packs.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Story trước"
                  onClick={goPrev}
                  className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-hairline bg-surface/85 text-ink shadow-sm sm:hidden"
                >
                  <Icon name="chevron-left" size={16} forceLucide />
                </button>
                <button
                  type="button"
                  aria-label="Story tiếp theo"
                  onClick={goNext}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-hairline bg-surface/85 text-ink shadow-sm sm:hidden"
                >
                  <Icon name="chevron-right" size={16} forceLucide />
                </button>
              </>
            )}

            <div
              className="w-full p-4"
              style={{
                backgroundColor: isGlass
                  ? theme === 'dark'
                    ? 'rgba(19, 34, 59, 0.78)'
                    : 'rgba(255, 255, 255, 0.8)'
                  : palette.surface,
                backdropFilter: isGlass ? 'blur(12px)' : undefined,
                borderRadius: pack.skin.radiusPreset === 'bubbly' ? '22px' : '14px',
                borderWidth: isSticker ? '2.5px' : isNotebook ? '2px' : '1px',
                borderStyle: isNotebook ? 'dashed' : 'solid',
                borderColor:
                  isSticker || isNotebook
                    ? (palette.skinBorder ?? palette.brandBorder)
                    : palette.hairline,
                boxShadow: isSticker
                  ? `0 5px 0 0 ${palette.skinShadow ?? palette.brandBorder}`
                  : isNotebook
                    ? `3px 3px 0 0 ${palette.skinShadow ?? palette.hairline}`
                    : '0 14px 32px rgba(15, 23, 42, 0.14)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: palette.brandText }}
                >
                  Ngân sách còn lại
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: palette.brandSoft,
                    color: palette.brandText,
                  }}
                >
                  Ngày 15/30
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between gap-3">
                <div className="min-w-0" style={{ color: palette.ink }}>
                  <MoneyAmount
                    amount={2450000}
                    currency="VND"
                    tone="neutral"
                    className="text-2xl font-bold [color:inherit]"
                  />
                  <p
                    className="mt-1 text-[11px] tabular-nums"
                    style={{ color: palette.inkMuted }}
                  >
                    Được tiêu ~163.000 đ/ngày
                  </p>
                </div>
                {pack.skin.heroMascot !== 'none' && (
                  <MascotIllustration mascot={pack.skin.heroMascot} size={62} />
                )}
              </div>

              <div className="relative mt-3.5 h-2.5 w-full rounded-full" style={{ backgroundColor: palette.subtle }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: '48%', backgroundColor: palette.brandPrimary }}
                />
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -bottom-0.5 w-0.5 -translate-x-1/2 rounded-full"
                  style={{ left: '50%', backgroundColor: palette.ink }}
                />
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {pack.previewSwatches.map((hex, i) => (
                    <span
                      key={`${pack.id}-story-sw-${i}`}
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: palette.inkSecondary }}
                >
                  {pack.skin.fontPreset === 'nunito' ? 'Nunito tròn' : 'Inter hiện đại'}
                </span>
              </div>
            </div>

            <p
              className="mt-4 text-center text-xs font-medium leading-relaxed"
              style={{ color: palette.ink }}
            >
              {meta.tagline}
            </p>

            <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
              {meta.highlights.map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-hairline bg-surface/85 px-2.5 py-0.5 text-[11px] font-semibold text-ink shadow-xs"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div className="relative z-10 flex items-center gap-2 p-4">
            <Button
              variant="secondary"
              size="md"
              leftIcon="palette"
              onClick={handleOpenStore}
              className="shrink-0 whitespace-nowrap"
            >
              Cửa hàng
            </Button>
            <Button
              variant="primary"
              size="md"
              leftIcon={isCurrentActive ? 'check' : 'eye'}
              disabled={isCurrentActive}
              onClick={handleTryApp}
              className="min-w-0 flex-1 whitespace-nowrap"
            >
              {isCurrentActive ? 'Đang dùng' : 'Dùng thử toàn app'}
            </Button>
          </div>
        </div>

        {/* Next story button */}
        {packs.length > 1 && (
          <button
            type="button"
            aria-label="Story tiếp theo"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-slate-900/70 text-white transition-colors hover:bg-slate-800 sm:flex"
          >
            <Icon name="chevron-right" size={18} forceLucide />
          </button>
        )}
      </div>
    </div>
  );
};
