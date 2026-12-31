import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import {
  WALLPAPER_ASSETS,
  getThemeStoreMeta,
  sortPacksForStore,
} from '@/themes';
import { Icon } from '@/components/Icon';
import { Badge, Card } from '@/components/ui';
import { ThemeStoryModal } from './ThemeStoryModal';

/**
 * Compact Story-style Theme Spotlight tile placed inside Overview's Bento grid.
 * Safely returns null when ThemeProvider is absent (e.g. isolated unit tests).
 */
export const ThemeStorySpotlight: React.FC = () => {
  const themeCtx = useOptionalTheme();
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);

  const storyPacks = useMemo(() => {
    if (!themeCtx) return [];
    return sortPacksForStore(themeCtx.allPacks).slice(0, 6);
  }, [themeCtx]);

  if (!themeCtx || storyPacks.length === 0) return null;

  const { activePack, theme } = themeCtx;

  return (
    <>
      <Card padding="sm" className="flex flex-col justify-between gap-2.5 sm:col-span-2">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-text">
              <Icon name="sparkles" size={14} forceLucide />
            </span>
            <div className="flex min-w-0 items-center gap-1.5">
              <h3 className="truncate text-xs font-semibold text-ink">Story Giao diện</h3>
              <Badge tone="brand">Dùng thử</Badge>
            </div>
          </div>

          <Link
            to="/themes"
            className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-semibold text-brand-text transition-colors hover:bg-brand-soft"
          >
            Cửa hàng
            <Icon name="chevron-right" size={13} forceLucide />
          </Link>
        </div>

        <div
          className="flex gap-2.5 overflow-x-auto px-1 pb-1"
          aria-label="Danh sách Story giao diện dùng thử"
        >
          {storyPacks.map((pack) => {
            const meta = getThemeStoreMeta(pack);
            const isActive = activePack.id === pack.id;
            const palette = theme === 'dark' ? pack.dark : pack.light;
            const wallpaperUrl =
              pack.backdrop.type === 'wallpaper' && pack.backdrop.wallpaperKey
                ? WALLPAPER_ASSETS[pack.backdrop.wallpaperKey]
                : null;
            const ringColor = isActive ? palette.brandPrimary : pack.previewSwatches[0];
            const microBadge = isActive
              ? 'Đang dùng'
              : meta.tier === 'plus'
                ? 'Plus'
                : meta.tier === 'limited'
                  ? 'Mới'
                  : 'Free';
            const shortName = pack.name
              .replace(/^DEFT\s+/i, '')
              .split('·')[0]
              .split('(')[0]
              .trim();

            return (
              <button
                key={pack.id}
                type="button"
                aria-label={`Xem Story giao diện ${pack.name}`}
                onClick={() => setSelectedPackId(pack.id)}
                className="group flex w-[76px] shrink-0 flex-col items-center gap-1.5 text-center focus:outline-none"
              >
                <span
                  className={`relative flex h-14 w-14 items-center justify-center rounded-2xl p-[2.5px] transition-transform group-hover:-translate-y-0.5 group-focus-visible:ring-2 group-focus-visible:ring-brand ${
                    isActive ? 'border-2 border-dashed' : 'border-2'
                  }`}
                  style={{ borderColor: ringColor }}
                >
                  <span
                    className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[12px]"
                    style={{ backgroundColor: palette.canvas }}
                  >
                    {wallpaperUrl ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-cover bg-center"
                        style={{
                          backgroundImage: `url(${wallpaperUrl})`,
                          opacity: theme === 'dark' ? 0.5 : 0.95,
                        }}
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          background: `linear-gradient(135deg, ${pack.previewSwatches[0]}33 0%, ${pack.previewSwatches[1]}55 100%)`,
                        }}
                      />
                    )}
                    <span
                      className="relative z-10 flex h-6 w-6 items-center justify-center rounded-lg border border-black/10 bg-white/90 shadow-xs"
                      style={{ color: pack.previewSwatches[0] }}
                    >
                      <Icon name={pack.icon} size={13} forceLucide />
                    </span>
                  </span>

                  <span
                    className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none shadow-xs ${
                      isActive
                        ? 'bg-brand text-white'
                        : meta.tier === 'plus'
                          ? 'bg-brand-soft text-brand-text ring-1 ring-brand-border/60'
                          : meta.tier === 'limited'
                            ? 'bg-warning text-white'
                            : 'bg-surface text-ink-secondary ring-1 ring-hairline'
                    }`}
                  >
                    {microBadge}
                  </span>
                </span>

                <span className="mt-1 max-w-[76px] truncate text-[11px] font-medium text-ink group-hover:text-brand-text">
                  {shortName}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <ThemeStoryModal
        open={selectedPackId !== null}
        packs={storyPacks}
        initialPackId={selectedPackId}
        onClose={() => setSelectedPackId(null)}
      />
    </>
  );
};
