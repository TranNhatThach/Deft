import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import {
  AI_THEME_PROMPT_TEMPLATE,
  WALLPAPER_ASSETS,
  WALLPAPER_LABELS,
  buildThemePackFromSeed,
  ensureAccessiblePrimaryHex,
  getContrastRatio,
  getThemeStoreMeta,
  isDateInEventWindow,
  sortPacksForStore,
  type AmbientFxType,
  type BackdropIntensity,
  type FontPreset,
  type MascotKey,
  type PatternAssetKey,
  type StoreTier,
  type SurfaceStyle,
  type ThemePack,
  type WallpaperAssetKey,
} from '@/themes';
import { triggerFileDownload } from '@/utils/format';
import { Icon } from '@/components/Icon';
import { MascotIllustration } from '@/components/theme/ThemeMascots';
import { ThemeStoryModal } from '@/components/theme/ThemeStoryModal';
import { Badge, Button, Card, Input, Select, Textarea } from '@/components/ui';

type StoreTab = 'store' | 'customize' | 'studio';
type TierFilter = 'all' | 'free' | 'plus' | 'limited' | 'custom';

const QUICK_SEED_COLORS = [
  { label: 'Hồng phấn', hex: '#d6336c' },
  { label: 'Xanh băng', hex: '#2563eb' },
  { label: 'Tím dịu', hex: '#7c3aed' },
  { label: 'Ngọc bích', hex: '#0e7468' },
  { label: 'Xanh biển', hex: '#0369a1' },
  { label: 'Cam ấm', hex: '#c2410c' },
] as const;

const SURFACE_LABELS: Record<SurfaceStyle, string> = {
  clean: 'Phẳng sạch',
  sticker: 'Sticker đậm',
  glass: 'Kính mờ',
  notebook: 'Sổ tay',
};

const TIER_FILTERS: ReadonlyArray<{ id: TierFilter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'free', label: 'Miễn phí' },
  { id: 'plus', label: 'DEFT Plus' },
  { id: 'limited', label: 'Phiên bản lẻ' },
  { id: 'custom', label: 'Tự tạo & AI' },
];

function resolveStoreTab(value: string | null): StoreTab {
  if (value === 'customize' || value === 'studio' || value === 'store') {
    return value;
  }
  return 'store';
}

function getTierBadgeTone(tier: StoreTier): 'safe' | 'brand' | 'warning' | 'neutral' {
  if (tier === 'free') return 'safe';
  if (tier === 'plus') return 'brand';
  if (tier === 'limited') return 'warning';
  return 'neutral';
}

export const ThemeStorePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = resolveStoreTab(searchParams.get('tab'));

  const {
    theme,
    themePreference,
    setThemePreference,
    packSelection,
    setPackSelection,
    activePack,
    activeSeasonalPack,
    allPacks,
    previewPackId,
    startPreview,
    themeOverrides,
    hasThemeOverrides,
    setThemeOverride,
    resetThemeOverrides,
    backdropIntensity,
    setBackdropIntensity,
    ambientFxEnabled,
    setAmbientFxEnabled,
    decorationsEnabled,
    setDecorationsEnabled,
    triggerCelebration,
    saveCustomPack,
    deleteCustomPack,
    importThemePackJson,
  } = useTheme();
  const { showToast } = useToast();

  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [storyOpen, setStoryOpen] = useState<boolean>(false);
  const [storyInitialId, setStoryInitialId] = useState<string | null>(null);
  const [studioTab, setStudioTab] = useState<'builder' | 'ai-json'>('builder');

  // Visual Seed Builder state
  const [customName, setCustomName] = useState<string>('');
  const [customHex, setCustomHex] = useState<string>('#d6336c');
  const [customBackdrop, setCustomBackdrop] = useState<string>('cute-pastel');
  const [customSurface, setCustomSurface] = useState<SurfaceStyle>('sticker');
  const [customFont, setCustomFont] = useState<FontPreset>('nunito');
  const [customAmbient, setCustomAmbient] = useState<AmbientFxType>('sparkles');
  const [customMascot, setCustomMascot] = useState<MascotKey>('cat');
  const [builderError, setBuilderError] = useState<string>('');

  // AI JSON Import state
  const [jsonInput, setJsonInput] = useState<string>('');
  const [jsonError, setJsonError] = useState<string>('');

  const safePreviewHex = useMemo(() => ensureAccessiblePrimaryHex(customHex), [customHex]);
  const previewContrast = useMemo(
    () => getContrastRatio(safePreviewHex, '#ffffff'),
    [safePreviewHex],
  );

  const sortedPacks = useMemo(() => sortPacksForStore(allPacks), [allPacks]);

  const featuredPack = useMemo<ThemePack | null>(() => {
    if (activeSeasonalPack) return activeSeasonalPack;
    return sortedPacks.find((p) => p.id === 'cute-pastel') ?? sortedPacks[0] ?? null;
  }, [activeSeasonalPack, sortedPacks]);

  const filteredPacks = useMemo(() => {
    if (tierFilter === 'all') return sortedPacks;
    return sortedPacks.filter((pack) => {
      const meta = getThemeStoreMeta(pack);
      if (tierFilter === 'custom') {
        return meta.tier === 'custom' || meta.tier === 'community';
      }
      return meta.tier === tierFilter;
    });
  }, [sortedPacks, tierFilter]);

  const setTab = (tab: StoreTab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const openStoryAt = (packId: string | null) => {
    setStoryInitialId(packId);
    setStoryOpen(true);
  };

  const handleSaveCustomSeed = (e: React.FormEvent) => {
    e.preventDefault();
    setBuilderError('');
    const trimmed = customName.trim();
    if (trimmed.length < 2) {
      setBuilderError('Vui lòng đặt tên giao diện ít nhất 2 ký tự.');
      return;
    }

    const isPattern =
      customBackdrop === 'pattern:dots' ||
      customBackdrop === 'pattern:snowflakes' ||
      customBackdrop === 'pattern:grid';

    const pack = buildThemePackFromSeed({
      id: trimmed,
      name: trimmed,
      description: `Phong cách ${SURFACE_LABELS[customSurface]}, font ${customFont === 'nunito' ? 'Nunito tròn' : 'Inter'} (chuẩn WCAG AA).`,
      primaryHex: customHex,
      wallpaperKey:
        !isPattern && customBackdrop !== 'none'
          ? (customBackdrop as WallpaperAssetKey)
          : 'none',
      patternKey: isPattern ? (customBackdrop.replace('pattern:', '') as PatternAssetKey) : undefined,
      surfaceStyle: customSurface,
      fontPreset: customFont,
      ambientFx: customAmbient,
      iconPack: customSurface === 'sticker' || customSurface === 'glass' ? 'cute-svg' : 'lucide',
      heroMascot: customMascot,
      source: 'custom',
    });

    saveCustomPack(pack, true);
    setCustomName('');
    showToast({ variant: 'success', title: `Đã áp dụng gói "${pack.name}"` });
    triggerCelebration();
  };

  const handleImportAiJson = (e: React.FormEvent) => {
    e.preventDefault();
    setJsonError('');
    if (!jsonInput.trim()) {
      setJsonError('Vui lòng dán nội dung JSON gói giao diện.');
      return;
    }
    const result = importThemePackJson(jsonInput);
    if (!result.ok) {
      setJsonError(result.error);
      return;
    }
    setJsonInput('');
    showToast({
      variant: 'success',
      title: `Đã nhập & áp dụng "${result.pack.name}"`,
      description: 'Tương phản nút và màu cảnh báo ngân sách đã được kiểm duyệt tự động.',
    });
    triggerCelebration();
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_THEME_PROMPT_TEMPLATE);
      showToast({
        variant: 'success',
        title: 'Đã sao chép Prompt ThemeSkin V2 cho AI',
        description: 'Dán vào AI rồi nhập JSON kết quả vào ô bên dưới.',
      });
    } catch {
      showToast({
        variant: 'info',
        title: 'Không thể tự động sao chép',
        description: 'Bạn có thể dùng mẫu JSON gợi ý trực tiếp bên dưới.',
      });
    }
  };

  const renderPackPreview = (pack: ThemePack) => {
    const wallpaperUrl =
      pack.backdrop.type === 'wallpaper' && pack.backdrop.wallpaperKey
        ? WALLPAPER_ASSETS[pack.backdrop.wallpaperKey]
        : null;
    const palette = theme === 'dark' ? pack.dark : pack.light;
    const isSticker = pack.skin.surfaceStyle === 'sticker';
    const isNotebook = pack.skin.surfaceStyle === 'notebook';
    const isGlass = pack.skin.surfaceStyle === 'glass';

    return (
      <div
        className="relative h-24 w-full overflow-hidden rounded-xl border border-hairline"
        style={{ backgroundColor: palette.canvas }}
      >
        {wallpaperUrl ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-bottom bg-no-repeat"
            style={{
              backgroundImage: `url(${wallpaperUrl})`,
              opacity: theme === 'dark' ? 0.38 : 0.96,
            }}
          />
        ) : pack.backdrop.type === 'pattern' ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-65"
            style={{
              backgroundImage: `radial-gradient(${palette.hairline} 1.5px, transparent 1.5px)`,
              backgroundSize: '14px 14px',
            }}
          />
        ) : null}

        <div
          className="relative z-10 m-3 flex items-center justify-between px-3 py-2.5"
          style={{
            backgroundColor: isGlass
              ? theme === 'dark'
                ? 'rgba(19, 34, 59, 0.72)'
                : 'rgba(255, 255, 255, 0.74)'
              : palette.surface,
            backdropFilter: isGlass ? 'blur(8px)' : undefined,
            borderRadius: pack.skin.radiusPreset === 'bubbly' ? '14px' : '8px',
            borderWidth: isSticker ? '2px' : isNotebook ? '1.5px' : '1px',
            borderStyle: isNotebook ? 'dashed' : 'solid',
            borderColor:
              isSticker || isNotebook
                ? (palette.skinBorder ?? palette.brandBorder)
                : palette.hairline,
            boxShadow: isSticker
              ? `0 3px 0 0 ${palette.skinShadow ?? palette.brandBorder}`
              : isNotebook
                ? `2px 2px 0 0 ${palette.skinShadow ?? palette.hairline}`
                : '0 2px 6px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div className="space-y-1.5">
            <span
              className="block h-2 w-16 rounded-full"
              style={{ backgroundColor: palette.brandPrimary }}
            />
            <span
              className="block h-1.5 w-10 rounded-full opacity-55"
              style={{ backgroundColor: palette.inkMuted }}
            />
          </div>
          <div className="flex items-center gap-1">
            {pack.previewSwatches.map((hex, i) => (
              <span
                key={`${pack.id}-store-sw-${i}`}
                className="h-3.5 w-3.5 rounded-full border border-black/10"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  const featuredMeta = featuredPack ? getThemeStoreMeta(featuredPack) : null;
  const featuredPalette = featuredPack
    ? theme === 'dark'
      ? featuredPack.dark
      : featuredPack.light
    : null;
  const featuredWallpaper =
    featuredPack &&
    featuredPack.backdrop.type === 'wallpaper' &&
    featuredPack.backdrop.wallpaperKey
      ? WALLPAPER_ASSETS[featuredPack.backdrop.wallpaperKey]
      : null;

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-tight text-ink">Cửa hàng Giao diện</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Khám phá, xem thử trực tiếp dạng Story và cá nhân hóa DEFT theo phong cách của bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-hairline bg-subtle p-1">
            {([
              { id: 'light', label: 'Sáng', icon: 'sun' },
              { id: 'dark', label: 'Tối', icon: 'moon' },
              { id: 'system', label: 'Hệ thống', icon: 'settings' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={themePreference === item.id}
                onClick={() => setThemePreference(item.id)}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                  themePreference === item.id
                    ? 'bg-surface font-semibold text-brand-text shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <Icon name={item.icon} size={13} forceLucide />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
          </div>

          <Button
            variant="soft"
            size="sm"
            leftIcon="sparkles"
            onClick={() => openStoryAt(featuredPack?.id ?? null)}
          >
            Xem Story nổi bật
          </Button>
        </div>
      </div>

      {/* Honest Beta Disclosure Strip */}
      <div className="flex items-start gap-3 rounded-2xl border border-brand-border/70 bg-brand-soft/60 px-4 py-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
          <Icon name="info" size={15} forceLucide />
        </span>
        <div className="min-w-0 text-xs leading-relaxed text-ink">
          <span className="font-semibold text-brand-text">Giai đoạn Beta mở rộng: </span>
          Tất cả gói giao diện <strong className="font-semibold">DEFT Plus</strong> và phiên bản lẻ hiện đều đang{' '}
          <strong className="font-semibold">mở dùng thử miễn phí</strong>. Bạn có thể xem thử toàn app hoặc áp dụng ngay — không phát sinh thanh toán.
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Khu vực Cửa hàng Giao diện"
        className="grid grid-cols-3 gap-1 rounded-2xl border border-hairline bg-subtle p-1 sm:inline-flex"
      >
        {(
          [
            { id: 'store', label: 'Cửa hàng', shortLabel: 'Cửa hàng', icon: 'palette' },
            { id: 'customize', label: 'Tinh chỉnh giao diện', shortLabel: 'Tinh chỉnh', icon: 'sliders-horizontal' },
            { id: 'studio', label: 'Studio AI & Tự tạo', shortLabel: 'Studio AI', icon: 'wand-2' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setTab(tab.id)}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:px-3 ${
              activeTab === tab.id
                ? 'bg-surface text-brand-text shadow-xs'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Icon name={tab.icon} size={14} forceLucide />
            <span className="sm:hidden">{tab.shortLabel}</span>
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab 1: Store Catalog */}
      {activeTab === 'store' && (
        <div className="space-y-5">
          {/* Featured Spotlight Hero Card */}
          {featuredPack && featuredMeta && featuredPalette && (
            <div
              className="relative overflow-hidden rounded-3xl border border-hairline p-5 shadow-sm sm:p-6"
              style={{ backgroundColor: featuredPalette.canvas }}
            >
              {featuredWallpaper && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                  style={{
                    backgroundImage: `url(${featuredWallpaper})`,
                    opacity: theme === 'dark' ? 0.3 : 0.72,
                  }}
                />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    theme === 'dark'
                      ? 'linear-gradient(90deg, rgba(15,23,42,0.88) 0%, rgba(15,23,42,0.52) 100%)'
                      : 'linear-gradient(90deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.48) 100%)',
                }}
              />

              <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-lg space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="brand">Nổi bật</Badge>
                    <Badge tone={getTierBadgeTone(featuredMeta.tier)}>
                      {featuredMeta.betaFreeTrial
                        ? `${featuredMeta.priceLabel} · Dùng thử Beta`
                        : featuredMeta.priceLabel}
                    </Badge>
                    {featuredPack.eventWindow && isDateInEventWindow(featuredPack.eventWindow) && (
                      <Badge tone="safe">Đang diễn ra</Badge>
                    )}
                  </div>

                  <h3 className="text-xl font-bold tracking-tight" style={{ color: featuredPalette.ink }}>
                    {featuredPack.name}
                  </h3>
                  <p className="text-xs leading-relaxed sm:text-sm" style={{ color: featuredPalette.inkSecondary }}>
                    {featuredMeta.tagline}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {featuredMeta.highlights.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full border border-hairline bg-surface/90 px-2.5 py-0.5 text-[11px] font-semibold text-ink shadow-xs"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <Button
                      variant="primary"
                      size="md"
                      leftIcon="eye"
                      onClick={() => startPreview(featuredPack.id)}
                    >
                      Dùng thử toàn app
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      disabled={activePack.id === featuredPack.id}
                      onClick={() => {
                        setPackSelection(featuredPack.id);
                        showToast({
                          variant: 'success',
                          title: `Đã áp dụng "${featuredPack.name}"`,
                        });
                      }}
                    >
                      {activePack.id === featuredPack.id ? 'Đang dùng' : 'Áp dụng ngay'}
                    </Button>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-center gap-2 self-center sm:pr-4">
                  {featuredPack.skin.heroMascot !== 'none' && (
                    <MascotIllustration mascot={featuredPack.skin.heroMascot} size={92} />
                  )}
                  <div className="flex items-center gap-1.5 rounded-full border border-hairline bg-surface/90 px-3 py-1.5 shadow-xs">
                    {featuredPack.previewSwatches.map((hex, i) => (
                      <span
                        key={`feat-sw-${i}`}
                        className="h-4 w-4 rounded-full border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc gói giao diện">
            {TIER_FILTERS.map((item) => {
              const active = tierFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTierFilter(item.id)}
                  className={`inline-flex h-8 items-center rounded-full border px-3 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-brand bg-brand-soft text-brand-text'
                      : 'border-hairline bg-surface text-ink-secondary hover:border-brand-border hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Store Pack Grid */}
          {filteredPacks.length === 0 ? (
            <Card padding="md" className="text-center">
              <p className="text-xs text-ink-muted">
                Chưa có gói giao diện nào trong mục này.
              </p>
              {tierFilter === 'custom' && (
                <Button
                  variant="soft"
                  size="sm"
                  leftIcon="wand-2"
                  className="mt-3"
                  onClick={() => setTab('studio')}
                >
                  Mở Studio AI &amp; Tự tạo
                </Button>
              )}
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPacks.map((pack) => {
                const meta = getThemeStoreMeta(pack);
                const isSelected = activePack.id === pack.id;
                const isPreviewingThis = previewPackId === pack.id;
                const isActiveSeason = Boolean(
                  pack.eventWindow && isDateInEventWindow(pack.eventWindow),
                );
                const isRemovable = pack.source === 'custom' || pack.source === 'ai';

                return (
                  <div
                    key={pack.id}
                    className={`relative flex flex-col rounded-2xl border p-3.5 transition-all ${
                      isPreviewingThis
                        ? 'border-warning bg-warning/5 ring-1 ring-warning/40'
                        : isSelected
                          ? 'border-brand bg-brand-soft/35 ring-1 ring-brand-border'
                          : 'border-hairline bg-surface hover:border-brand-border/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openStoryAt(pack.id)}
                      className="flex flex-1 flex-col text-left focus:outline-none"
                    >
                      {renderPackPreview(pack)}

                      <div className="mt-3 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Icon name={pack.icon} size={14} className="shrink-0 text-brand-text" forceLucide />
                            <span className="truncate text-xs font-bold text-ink">{pack.name}</span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-muted">
                            {meta.tagline}
                          </p>
                        </div>
                        {isSelected && (
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                            <Icon name="check" size={13} forceLucide />
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone={getTierBadgeTone(meta.tier)}>
                          {meta.betaFreeTrial
                            ? `${meta.priceLabel} · Dùng thử Beta`
                            : meta.priceLabel}
                        </Badge>
                        {isActiveSeason && pack.eventWindow && (
                          <Badge tone="brand">{pack.eventWindow.badgeLabel}</Badge>
                        )}
                        <Badge tone="neutral">{SURFACE_LABELS[pack.skin.surfaceStyle]}</Badge>
                        {pack.skin.fontPreset === 'nunito' && (
                          <Badge tone="neutral">Nunito tròn</Badge>
                        )}
                        {isPreviewingThis && <Badge tone="warning">Đang xem thử</Badge>}
                      </div>
                    </button>

                    <div className="mt-3 flex items-center gap-2 border-t border-hairline/70 pt-2.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon="eye"
                        aria-label={`Dùng thử ${pack.name}`}
                        className="flex-1"
                        onClick={() => startPreview(pack.id)}
                      >
                        Dùng thử
                      </Button>
                      <Button
                        variant={isSelected ? 'secondary' : 'primary'}
                        size="sm"
                        aria-label={isSelected ? `Đang dùng ${pack.name}` : `Áp dụng ${pack.name}`}
                        className="flex-1"
                        disabled={isSelected}
                        onClick={() => {
                          setPackSelection(pack.id);
                          showToast({
                            variant: 'success',
                            title: `Đã áp dụng "${pack.name}"`,
                          });
                        }}
                      >
                        {isSelected ? 'Đang dùng' : 'Áp dụng'}
                      </Button>
                    </div>

                    {isRemovable && (
                      <div className="absolute right-5 top-5 z-20 flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Xuất JSON gói giao diện ${pack.name}`}
                          onClick={() => {
                            triggerFileDownload(
                              JSON.stringify(pack, null, 2),
                              `deft-theme-${pack.id}.json`,
                              'application/json;charset=utf-8',
                            );
                            showToast({
                              variant: 'success',
                              title: `Đã xuất JSON gói "${pack.name}"`,
                            });
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-surface/90 text-ink-muted shadow-xs transition-colors hover:text-brand-text"
                        >
                          <Icon name="download" size={13} forceLucide />
                        </button>
                        <button
                          type="button"
                          aria-label={`Xóa gói giao diện ${pack.name}`}
                          onClick={() => {
                            deleteCustomPack(pack.id);
                            showToast({
                              variant: 'info',
                              title: `Đã xóa gói "${pack.name}"`,
                            });
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-surface/90 text-ink-muted shadow-xs transition-colors hover:text-exceeded"
                        >
                          <Icon name="trash-2" size={13} forceLucide />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Customize Layer Overrides */}
      {activeTab === 'customize' && (
        <Card padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-ink">Tự động theo mùa / sự kiện</h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                {activeSeasonalPack
                  ? `Đang trong lịch: ${activeSeasonalPack.name}`
                  : 'Dùng mặc định Soft Blue khi ngoài mùa sự kiện.'}
              </p>
            </div>
            <Button
              variant={packSelection === 'auto' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setPackSelection('auto')}
            >
              {packSelection === 'auto' ? 'Đang bật tự động' : 'Bật tự động'}
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 border-t border-hairline pt-4 sm:grid-cols-3">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-subtle/40 px-3 py-2.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Icon name="image" size={14} className="text-brand-text" forceLucide />
                Nền
              </span>
              <div role="group" aria-label="Mức hiển thị hình nền" className="inline-flex rounded-lg bg-surface p-0.5 ring-1 ring-hairline">
                {(
                  [
                    { value: 'off', label: 'Tắt' },
                    { value: 'subtle', label: 'Vừa' },
                    { value: 'vivid', label: 'Rõ' },
                  ] as Array<{ value: BackdropIntensity; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={backdropIntensity === opt.value}
                    onClick={() => setBackdropIntensity(opt.value)}
                    className={`h-6 rounded-md px-2 text-[11px] font-medium transition-colors ${
                      backdropIntensity === opt.value
                        ? 'bg-brand-soft font-semibold text-brand-text'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-subtle/40 px-3 py-2.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Icon name="sparkles" size={14} className="text-brand-text" forceLucide />
                Hoạt ảnh
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={ambientFxEnabled}
                onClick={() => setAmbientFxEnabled(!ambientFxEnabled)}
                className={`inline-flex h-7 items-center rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                  ambientFxEnabled
                    ? 'bg-brand-soft text-brand-text'
                    : 'bg-surface text-ink-muted ring-1 ring-hairline'
                }`}
              >
                {ambientFxEnabled ? 'Bật' : 'Tắt'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-subtle/40 px-3 py-2.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Icon name="heart" size={14} className="text-brand-text" forceLucide />
                Trang trí
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={decorationsEnabled}
                onClick={() => setDecorationsEnabled(!decorationsEnabled)}
                className={`inline-flex h-7 items-center rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                  decorationsEnabled
                    ? 'bg-brand-soft text-brand-text'
                    : 'bg-surface text-ink-muted ring-1 ring-hairline'
                }`}
              >
                {decorationsEnabled ? 'Bật' : 'Tắt'}
              </button>
            </div>
          </div>

          <div className="space-y-3 border-t border-hairline pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Ghi đè từng lớp giao diện
              </p>
              {hasThemeOverrides && (
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon="rotate-ccw"
                  onClick={() => {
                    resetThemeOverrides();
                    showToast({ variant: 'info', title: 'Đã đặt lại theo Theme gốc' });
                  }}
                >
                  Đặt lại theo Theme gốc
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Select
                id="store-override-icon-pack"
                label="Bộ Icon"
                value={themeOverrides.iconPack ?? 'theme'}
                onChange={(e) =>
                  setThemeOverride(
                    'iconPack',
                    e.target.value === 'theme'
                      ? undefined
                      : (e.target.value as 'lucide' | 'cute-svg' | 'duotone-soft'),
                  )
                }
              >
                <option value="theme">Theo Theme gốc</option>
                <option value="lucide">Lucide (nét đơn)</option>
                <option value="duotone-soft">Duotone Soft (phủ màu nhẹ)</option>
                <option value="cute-svg">Cute SVG (minh họa)</option>
              </Select>

              <Select
                id="store-override-font"
                label="Font chữ"
                value={themeOverrides.fontPreset ?? 'theme'}
                onChange={(e) =>
                  setThemeOverride(
                    'fontPreset',
                    e.target.value === 'theme'
                      ? undefined
                      : (e.target.value as 'inter' | 'nunito'),
                  )
                }
              >
                <option value="theme">Theo Theme gốc</option>
                <option value="inter">Inter (hiện đại)</option>
                <option value="nunito">Nunito (bo tròn)</option>
              </Select>

              <Select
                id="store-override-wallpaper"
                label="Hình nền"
                value={themeOverrides.wallpaperKey ?? 'theme'}
                onChange={(e) =>
                  setThemeOverride(
                    'wallpaperKey',
                    e.target.value === 'theme'
                      ? undefined
                      : (e.target.value as 'none' | WallpaperAssetKey),
                  )
                }
              >
                <option value="theme">Theo Theme gốc</option>
                <option value="none">Không dùng nền</option>
                <option value="winter-frost">Mùa Đông · Winter Frost</option>
                <option value="cute-pastel">Cute Pastel · Mây &amp; Sao</option>
                <option value="spring-blossom">Mùa Xuân · Hoa Đào</option>
                <option value="autumn-study">Mùa Thu · Tự Học</option>
              </Select>
            </div>
          </div>
        </Card>
      )}

      {/* Tab 3: AI & Custom Full-Skin Studio */}
      {activeTab === 'studio' && (
        <Card padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="skin-icon-box flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
                <Icon name="wand-2" size={16} forceLucide />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Studio tùy biến Full-Skin &amp; Thiết kế với AI
                </h3>
                <p className="text-xs text-ink-muted">
                  Tự phối màu, kiểu viền, font chữ, mascot, hoạt ảnh hoặc nhập JSON từ AI.
                </p>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Chế độ Studio"
              className="inline-flex rounded-xl border border-hairline bg-subtle p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={studioTab === 'builder'}
                onClick={() => setStudioTab('builder')}
                className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors ${
                  studioTab === 'builder'
                    ? 'bg-surface font-semibold text-brand-text shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Tạo nhanh Full-Skin
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={studioTab === 'ai-json'}
                onClick={() => setStudioTab('ai-json')}
                className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors ${
                  studioTab === 'ai-json'
                    ? 'bg-surface font-semibold text-brand-text shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Nhập JSON từ AI
              </button>
            </div>
          </div>

          {studioTab === 'builder' ? (
            <form onSubmit={handleSaveCustomSeed} className="space-y-4 border-t border-hairline pt-4">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <Input
                  id="store-custom-theme-name"
                  label="Tên gói giao diện"
                  maxLength={40}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Ví dụ: Noel Cute, Tím Mộng Mơ..."
                  error={builderError || undefined}
                />

                <Select
                  id="store-custom-theme-backdrop"
                  label="Hình nền / Họa tiết"
                  value={customBackdrop}
                  onChange={(e) => setCustomBackdrop(e.target.value)}
                >
                  <option value="cute-pastel">{WALLPAPER_LABELS['cute-pastel']}</option>
                  <option value="winter-frost">{WALLPAPER_LABELS['winter-frost']}</option>
                  <option value="spring-blossom">{WALLPAPER_LABELS['spring-blossom']}</option>
                  <option value="autumn-study">{WALLPAPER_LABELS['autumn-study']}</option>
                  <option value="pattern:snowflakes">Họa tiết: Tuyết mịn</option>
                  <option value="pattern:dots">Họa tiết: Chấm bi</option>
                  <option value="pattern:grid">Họa tiết: Lưới sổ tay</option>
                  <option value="none">{WALLPAPER_LABELS.none}</option>
                </Select>

                <Select
                  id="store-custom-theme-surface"
                  label="Kiểu viền & chất liệu thẻ"
                  value={customSurface}
                  onChange={(e) => setCustomSurface(e.target.value as SurfaceStyle)}
                >
                  <option value="sticker">Sticker đậm + bóng cứng</option>
                  <option value="glass">Kính mờ trong suốt</option>
                  <option value="notebook">Sổ tay nét đứt</option>
                  <option value="clean">Phẳng sạch hiện đại</option>
                </Select>

                <Select
                  id="store-custom-theme-font"
                  label="Kiểu chữ"
                  value={customFont}
                  onChange={(e) => setCustomFont(e.target.value as FontPreset)}
                >
                  <option value="nunito">Nunito (tròn, dễ thương)</option>
                  <option value="inter">Inter (sắc nét, hiện đại)</option>
                </Select>

                <Select
                  id="store-custom-theme-ambient"
                  label="Hoạt ảnh nền"
                  value={customAmbient}
                  onChange={(e) => setCustomAmbient(e.target.value as AmbientFxType)}
                >
                  <option value="sparkles">Sao lấp lánh</option>
                  <option value="snow">Tuyết rơi nhẹ</option>
                  <option value="petals">Cánh hoa / lá rơi</option>
                  <option value="bubbles">Bong bóng bay</option>
                  <option value="none">Không dùng</option>
                </Select>

                <Select
                  id="store-custom-theme-mascot"
                  label="Mascot đồng hành"
                  value={customMascot}
                  onChange={(e) => setCustomMascot(e.target.value as MascotKey)}
                >
                  <option value="cat">Mèo pastel ôm đồng xu</option>
                  <option value="snowman">Người tuyết khăn xanh</option>
                  <option value="blossom">Hoa đào mặt cười</option>
                  <option value="fox">Cáo nhỏ mùa thu</option>
                  <option value="sprout">Mầm cây tiết kiệm</option>
                  <option value="none">Không dùng</option>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="store-custom-theme-color" className="text-xs font-semibold text-ink-secondary">
                    Màu chủ đạo (tự cân bằng WCAG AA)
                  </label>
                  <Badge tone="safe">
                    Tương phản {previewContrast.toFixed(1)}:1 · Đạt chuẩn AA
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="store-custom-theme-color"
                    type="color"
                    value={customHex}
                    onChange={(e) => setCustomHex(e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded-xl border border-hairline bg-surface p-1"
                  />
                  {QUICK_SEED_COLORS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => setCustomHex(preset.hex)}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors ${
                        customHex.toLowerCase() === preset.hex
                          ? 'border-brand bg-brand-soft text-brand-text'
                          : 'border-hairline bg-surface text-ink-secondary hover:text-ink'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: preset.hex }}
                      />
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="md" leftIcon="check">
                  Lưu &amp; Áp dụng Full-Skin
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleImportAiJson} className="space-y-3.5 border-t border-hairline pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-subtle/50 p-3 text-xs text-ink-secondary">
                <span>
                  Sao chép Prompt ThemeSkin V2 gửi cho AI, sau đó dán JSON kết quả vào đây. Mọi màu sắc, asset và hiệu ứng đều được kiểm duyệt an toàn.
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon="copy"
                  onClick={() => void handleCopyPrompt()}
                >
                  Sao chép Prompt AI
                </Button>
              </div>

              <Textarea
                id="store-ai-theme-json"
                label="Nội dung JSON gói giao diện"
                rows={6}
                value={jsonInput}
                onChange={(e) => {
                  setJsonInput(e.target.value);
                  setJsonError('');
                }}
                placeholder={`{\n  "name": "Mèo Dâu Pastel",\n  "primaryHex": "#D6336C",\n  "wallpaperKey": "cute-pastel",\n  "surfaceStyle": "sticker",\n  "fontPreset": "nunito",\n  "ambientFx": "sparkles",\n  "heroMascot": "cat"\n}`}
                error={jsonError || undefined}
                className="font-mono text-xs"
              />

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="md" leftIcon="code-2">
                  Kiểm duyệt &amp; Áp dụng JSON
                </Button>
              </div>
            </form>
          )}
        </Card>
      )}

      <ThemeStoryModal
        open={storyOpen}
        packs={sortedPacks}
        initialPackId={storyInitialId}
        onClose={() => setStoryOpen(false)}
      />
    </div>
  );
};
