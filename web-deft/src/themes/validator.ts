import type {
  AmbientFxType,
  CelebrationFxType,
  FontPreset,
  FrameDecoration,
  GoalArtStyle,
  IconContainerStyle,
  IconPackType,
  LogoAccessory,
  MascotKey,
  NavStyle,
  PatternAssetKey,
  ProgressStyle,
  ProgressThumbType,
  RadiusPreset,
  SurfaceStyle,
  ThemeBackdropConfig,
  ThemeCategory,
  ThemePack,
  ThemePaletteTokens,
  ThemeSkinConfig,
  WallpaperAssetKey,
} from './schema';

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6})$/;
const RGBA_COLOR_RE =
  /^rgba\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(0|1|0?\.\d+)\s*\)$/;
const SAFE_ID_RE = /^[a-z0-9][a-z0-9-_]{1,48}$/;

export const ALLOWED_WALLPAPER_KEYS: readonly WallpaperAssetKey[] = [
  'winter-frost',
  'spring-blossom',
  'autumn-study',
  'cute-pastel',
] as const;

export const ALLOWED_PATTERN_KEYS: readonly PatternAssetKey[] = [
  'dots',
  'snowflakes',
  'grid',
] as const;

const ALLOWED_CATEGORIES: readonly ThemeCategory[] = [
  'default',
  'seasonal',
  'event',
  'curated',
  'ai',
] as const;

const ALLOWED_SURFACE_STYLES: readonly SurfaceStyle[] = ['clean', 'sticker', 'glass', 'notebook'];
const ALLOWED_RADIUS: readonly RadiusPreset[] = ['modern', 'bubbly'];
const ALLOWED_FONTS: readonly FontPreset[] = ['inter', 'nunito'];
const ALLOWED_NAV: readonly NavStyle[] = ['docked', 'floating'];
const ALLOWED_ICON_CONTAINERS: readonly IconContainerStyle[] = ['soft', 'sticker', 'round'];
const ALLOWED_ICON_PACKS: readonly IconPackType[] = ['lucide', 'cute-svg', 'duotone-soft'];
const ALLOWED_PROGRESS: readonly ProgressStyle[] = ['solid', 'striped'];
const ALLOWED_THUMBS: readonly ProgressThumbType[] = ['none', 'snowflake', 'cat', 'blossom', 'leaf'];
const ALLOWED_FRAMES: readonly FrameDecoration[] = ['none', 'snow-cap', 'cute-ears', 'spring-petal', 'autumn-leaf'];
const ALLOWED_LOGO_ACC: readonly LogoAccessory[] = ['none', 'snowflake', 'cat-ears', 'blossom', 'leaf'];
const ALLOWED_AMBIENT: readonly AmbientFxType[] = ['none', 'snow', 'petals', 'sparkles', 'bubbles'];
const ALLOWED_CELEBRATION: readonly CelebrationFxType[] = ['none', 'hearts', 'snow', 'petals', 'confetti'];
const ALLOWED_MASCOTS: readonly MascotKey[] = ['none', 'cat', 'snowman', 'blossom', 'fox', 'sprout'];
const ALLOWED_GOAL_ART: readonly GoalArtStyle[] = ['bar', 'jar', 'plant', 'snowman'];

export const DEFAULT_CHART_COLORS = [
  '#2563EB',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#6366F1',
  '#EC4899',
  '#14B8A6',
  '#F97316',
] as const;

export const DEFAULT_SKIN_CONFIG: ThemeSkinConfig = {
  surfaceStyle: 'clean',
  radiusPreset: 'modern',
  fontPreset: 'inter',
  navStyle: 'docked',
  iconContainer: 'soft',
  iconPack: 'lucide',
  progressStyle: 'solid',
  progressThumb: 'none',
  frameDecoration: 'none',
  logoAccessory: 'none',
  ambientFx: 'none',
  celebrationFx: 'none',
  heroMascot: 'none',
  emptyArt: 'none',
  goalArt: 'bar',
  chartColors: DEFAULT_CHART_COLORS,
};

export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

export function isValidCssColor(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) || RGBA_COLOR_RE.test(trimmed);
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(r1 + (r2 - r1) * w, g1 + (g2 - g1) * w, b1 + (b2 - b1) * w);
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function ensureAccessiblePrimaryHex(hex: string): string {
  let candidate = isValidHexColor(hex) ? hex.trim() : '#2f6fed';
  let guard = 0;
  while (getContrastRatio(candidate, '#ffffff') < 4.5 && guard < 12) {
    candidate = mixHex(candidate, '#0f172a', 0.14);
    guard += 1;
  }
  return candidate;
}

function buildChartPaletteFromBrand(brandHex: string): string[] {
  return [
    brandHex,
    mixHex(brandHex, '#0ea5e9', 0.45),
    mixHex(brandHex, '#10b981', 0.55),
    mixHex(brandHex, '#f59e0b', 0.6),
    mixHex(brandHex, '#8b5cf6', 0.5),
    mixHex(brandHex, '#ec4899', 0.55),
    mixHex(brandHex, '#14b8a6', 0.55),
    mixHex(brandHex, '#f97316', 0.55),
  ];
}

function pickFromAllowlist<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return typeof val === 'string' && allowed.includes(val as T) ? (val as T) : fallback;
}

export function buildThemePackFromSeed(options: {
  id: string;
  name: string;
  description?: string;
  primaryHex: string;
  wallpaperKey?: WallpaperAssetKey | 'none';
  patternKey?: PatternAssetKey;
  surfaceStyle?: SurfaceStyle;
  fontPreset?: FontPreset;
  ambientFx?: AmbientFxType;
  iconPack?: IconPackType;
  heroMascot?: MascotKey;
  source?: 'custom' | 'ai';
}): ThemePack {
  const safeBrand = ensureAccessiblePrimaryHex(options.primaryHex);
  const safeHover = mixHex(safeBrand, '#0b1120', 0.16);
  const [r, g, b] = hexToRgb(safeBrand);
  const surfaceStyle = options.surfaceStyle ?? 'clean';
  const isCute = surfaceStyle === 'sticker';

  const lightCanvas = mixHex('#f8fafc', safeBrand, isCute ? 0.08 : 0.045);
  const lightSidebar = mixHex('#f1f5f9', safeBrand, 0.09);
  const lightSubtle = mixHex('#f1f5f9', safeBrand, 0.1);
  const lightHairline = mixHex('#e2e8f0', safeBrand, isCute ? 0.24 : 0.12);
  const lightSoft = mixHex('#ffffff', safeBrand, 0.12);
  const lightBorder = mixHex('#ffffff', safeBrand, 0.34);
  const lightText = mixHex(safeBrand, '#0f172a', 0.2);

  const darkCanvas = mixHex('#0b1120', safeBrand, 0.05);
  const darkSidebar = mixHex('#101828', safeBrand, 0.06);
  const darkSurface = mixHex('#151f32', safeBrand, 0.07);
  const darkSubtle = mixHex('#1d293e', safeBrand, 0.08);
  const darkHairline = mixHex('#27354f', safeBrand, 0.12);
  const darkBrandText = mixHex(safeBrand, '#ffffff', 0.56);

  const hasWallpaper =
    options.wallpaperKey &&
    options.wallpaperKey !== 'none' &&
    ALLOWED_WALLPAPER_KEYS.includes(options.wallpaperKey);

  const backdrop: ThemeBackdropConfig = hasWallpaper
    ? {
        type: 'wallpaper',
        wallpaperKey: options.wallpaperKey as WallpaperAssetKey,
        mobileWallpaperKey:
          options.wallpaperKey === 'cute-pastel'
            ? 'cute-pastel-mobile'
            : options.wallpaperKey === 'winter-frost'
              ? 'winter-frost-mobile'
              : undefined,
        lightOpacity: surfaceStyle === 'glass' ? 0.8 : 0.65,
        darkOpacity: 0.26,
        surfaceAlphaLight: surfaceStyle === 'glass' ? 0.78 : surfaceStyle === 'sticker' ? 0.94 : 0.98,
        surfaceAlphaDark: surfaceStyle === 'glass' ? 0.78 : 0.96,
      }
    : options.patternKey && ALLOWED_PATTERN_KEYS.includes(options.patternKey)
      ? {
          type: 'pattern',
          patternKey: options.patternKey,
          lightOpacity: 0.55,
          darkOpacity: 0.28,
        }
      : { type: 'none' };

  const slug = options.id
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

  const skin: ThemeSkinConfig = {
    surfaceStyle,
    radiusPreset: isCute ? 'bubbly' : 'modern',
    fontPreset: options.fontPreset ?? (isCute ? 'nunito' : 'inter'),
    navStyle: isCute || surfaceStyle === 'glass' ? 'floating' : 'docked',
    iconContainer: isCute ? 'sticker' : surfaceStyle === 'glass' ? 'round' : 'soft',
    iconPack: options.iconPack ?? (isCute ? 'cute-svg' : 'lucide'),
    progressStyle: isCute || surfaceStyle === 'glass' ? 'striped' : 'solid',
    progressThumb:
      options.wallpaperKey === 'winter-frost'
        ? 'snowflake'
        : options.wallpaperKey === 'spring-blossom'
          ? 'blossom'
          : options.wallpaperKey === 'autumn-study'
            ? 'leaf'
            : isCute
              ? 'cat'
              : 'none',
    frameDecoration:
      options.wallpaperKey === 'winter-frost'
        ? 'snow-cap'
        : options.wallpaperKey === 'spring-blossom'
          ? 'spring-petal'
          : options.wallpaperKey === 'autumn-study'
            ? 'autumn-leaf'
            : isCute
              ? 'cute-ears'
              : 'none',
    logoAccessory:
      options.wallpaperKey === 'winter-frost'
        ? 'snowflake'
        : options.wallpaperKey === 'spring-blossom'
          ? 'blossom'
          : options.wallpaperKey === 'autumn-study'
            ? 'leaf'
            : isCute
              ? 'cat-ears'
              : 'none',
    ambientFx:
      options.ambientFx ??
      (options.wallpaperKey === 'winter-frost'
        ? 'snow'
        : options.wallpaperKey === 'spring-blossom'
          ? 'petals'
          : isCute
            ? 'sparkles'
            : 'none'),
    celebrationFx: isCute ? 'hearts' : options.wallpaperKey === 'winter-frost' ? 'snow' : 'confetti',
    heroMascot:
      options.heroMascot ??
      (options.wallpaperKey === 'winter-frost'
        ? 'snowman'
        : options.wallpaperKey === 'spring-blossom'
          ? 'blossom'
          : options.wallpaperKey === 'autumn-study'
            ? 'fox'
            : isCute
              ? 'cat'
              : 'none'),
    emptyArt:
      options.heroMascot ??
      (options.wallpaperKey === 'winter-frost'
        ? 'snowman'
        : isCute
          ? 'cat'
          : 'none'),
    goalArt: isCute ? 'jar' : options.wallpaperKey === 'winter-frost' ? 'snowman' : 'plant',
    chartColors: buildChartPaletteFromBrand(safeBrand),
  };

  return {
    schemaVersion: 2,
    id: slug.length >= 2 ? `ai-${slug}` : `ai-pack-${Date.now().toString(36)}`,
    name: options.name.trim().slice(0, 48) || 'Giao diện tùy chỉnh',
    description:
      options.description?.trim().slice(0, 140) ||
      'Gói giao diện ThemeSkin V2 tùy chỉnh với tương phản WCAG AA tự động.',
    category: options.source === 'ai' ? 'ai' : 'curated',
    icon: options.source === 'ai' ? 'wand-2' : 'palette',
    previewSwatches: [lightCanvas, safeBrand, lightSoft],
    light: {
      canvas: lightCanvas,
      sidebar: lightSidebar,
      surface: '#ffffff',
      subtle: lightSubtle,
      hairline: lightHairline,
      ink: '#0f172a',
      inkSecondary: '#475569',
      inkMuted: '#52627a',
      brandPrimary: safeBrand,
      brandHover: safeHover,
      brandSoft: lightSoft,
      brandBorder: lightBorder,
      brandText: lightText,
      skinBorder: mixHex(safeBrand, '#ffffff', 0.45),
      skinShadow: mixHex(safeBrand, '#ffffff', 0.62),
    },
    dark: {
      canvas: darkCanvas,
      sidebar: darkSidebar,
      surface: darkSurface,
      subtle: darkSubtle,
      hairline: darkHairline,
      ink: '#f8fafc',
      inkSecondary: '#9fb0c9',
      inkMuted: '#94a7c4',
      brandPrimary: safeBrand,
      brandHover: safeHover,
      brandSoft: `rgba(${r}, ${g}, ${b}, 0.16)`,
      brandBorder: `rgba(${r}, ${g}, ${b}, 0.34)`,
      brandText: darkBrandText,
      skinBorder: mixHex(safeBrand, '#0f172a', 0.35),
      skinShadow: '#050811',
    },
    backdrop,
    skin,
    source: options.source ?? 'ai',
  };
}

function validatePalette(raw: unknown, fallback: ThemePaletteTokens): ThemePaletteTokens | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const keys: Array<keyof ThemePaletteTokens> = [
    'canvas',
    'sidebar',
    'surface',
    'subtle',
    'hairline',
    'ink',
    'inkSecondary',
    'inkMuted',
    'brandPrimary',
    'brandHover',
    'brandSoft',
    'brandBorder',
    'brandText',
    'skinBorder',
    'skinShadow',
  ];

  const result: Partial<ThemePaletteTokens> = {};
  for (const key of keys) {
    const val = obj[key];
    if (val === undefined) {
      if (fallback[key] !== undefined) result[key] = fallback[key];
    } else if (isValidCssColor(val)) {
      result[key] = val.trim();
    } else {
      return null;
    }
  }

  if (isValidHexColor(result.brandPrimary)) {
    result.brandPrimary = ensureAccessiblePrimaryHex(result.brandPrimary);
  }
  return result as ThemePaletteTokens;
}

function sanitizeSkin(raw: unknown, fallback: ThemeSkinConfig): ThemeSkinConfig {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const s = raw as Record<string, unknown>;
  const chartColors =
    Array.isArray(s.chartColors) && s.chartColors.length >= 4 && s.chartColors.every(isValidHexColor)
      ? s.chartColors.slice(0, 8)
      : fallback.chartColors;

  return {
    surfaceStyle: pickFromAllowlist(s.surfaceStyle, ALLOWED_SURFACE_STYLES, fallback.surfaceStyle),
    radiusPreset: pickFromAllowlist(s.radiusPreset, ALLOWED_RADIUS, fallback.radiusPreset),
    fontPreset: pickFromAllowlist(s.fontPreset, ALLOWED_FONTS, fallback.fontPreset),
    navStyle: pickFromAllowlist(s.navStyle, ALLOWED_NAV, fallback.navStyle),
    iconContainer: pickFromAllowlist(s.iconContainer, ALLOWED_ICON_CONTAINERS, fallback.iconContainer),
    iconPack: pickFromAllowlist(s.iconPack, ALLOWED_ICON_PACKS, fallback.iconPack),
    progressStyle: pickFromAllowlist(s.progressStyle, ALLOWED_PROGRESS, fallback.progressStyle),
    progressThumb: pickFromAllowlist(s.progressThumb, ALLOWED_THUMBS, fallback.progressThumb),
    frameDecoration: pickFromAllowlist(s.frameDecoration, ALLOWED_FRAMES, fallback.frameDecoration),
    logoAccessory: pickFromAllowlist(s.logoAccessory, ALLOWED_LOGO_ACC, fallback.logoAccessory),
    ambientFx: pickFromAllowlist(s.ambientFx, ALLOWED_AMBIENT, fallback.ambientFx),
    celebrationFx: pickFromAllowlist(s.celebrationFx, ALLOWED_CELEBRATION, fallback.celebrationFx),
    heroMascot: pickFromAllowlist(s.heroMascot, ALLOWED_MASCOTS, fallback.heroMascot),
    emptyArt: pickFromAllowlist(s.emptyArt, ALLOWED_MASCOTS, fallback.emptyArt),
    goalArt: pickFromAllowlist(s.goalArt, ALLOWED_GOAL_ART, fallback.goalArt),
    chartColors,
    greeting: typeof s.greeting === 'string' ? s.greeting.trim().slice(0, 90) : fallback.greeting,
  };
}

export interface ValidationResult {
  ok: true;
  pack: ThemePack;
}

export interface ValidationFailure {
  ok: false;
  error: string;
}

export function validateThemePackPayload(
  raw: unknown,
  fallbackPack: ThemePack,
): ValidationResult | ValidationFailure {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Định dạng JSON phải là một đối tượng (object).' };
  }
  const obj = raw as Record<string, unknown>;

  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (name.length < 2 || name.length > 48) {
    return { ok: false, error: 'Trường "name" cần từ 2 đến 48 ký tự.' };
  }

  // Shortcut seed mode for AI prompt responses
  if (typeof obj.primaryHex === 'string' && !obj.light && !obj.dark) {
    if (!isValidHexColor(obj.primaryHex)) {
      return { ok: false, error: 'Trường "primaryHex" phải là mã màu HEX 6 ký tự (ví dụ: #2F6FED).' };
    }
    const wallpaperKey =
      typeof obj.wallpaperKey === 'string' &&
      ALLOWED_WALLPAPER_KEYS.includes(obj.wallpaperKey as WallpaperAssetKey)
        ? (obj.wallpaperKey as WallpaperAssetKey)
        : undefined;
    const patternKey =
      typeof obj.patternKey === 'string' &&
      ALLOWED_PATTERN_KEYS.includes(obj.patternKey as PatternAssetKey)
        ? (obj.patternKey as PatternAssetKey)
        : undefined;

    const generated = buildThemePackFromSeed({
      id: typeof obj.id === 'string' ? obj.id : name,
      name,
      description: typeof obj.description === 'string' ? obj.description : undefined,
      primaryHex: obj.primaryHex,
      wallpaperKey,
      patternKey,
      surfaceStyle: pickFromAllowlist(obj.surfaceStyle, ALLOWED_SURFACE_STYLES, 'clean'),
      fontPreset: pickFromAllowlist(obj.fontPreset, ALLOWED_FONTS, obj.surfaceStyle === 'sticker' ? 'nunito' : 'inter'),
      ambientFx: pickFromAllowlist(obj.ambientFx, ALLOWED_AMBIENT, 'none'),
      iconPack: pickFromAllowlist(obj.iconPack, ALLOWED_ICON_PACKS, obj.surfaceStyle === 'sticker' ? 'cute-svg' : 'lucide'),
      heroMascot: pickFromAllowlist(obj.heroMascot, ALLOWED_MASCOTS, 'none'),
      source: 'ai',
    });
    return { ok: true, pack: generated };
  }

  const rawId = typeof obj.id === 'string' ? obj.id.trim().toLowerCase() : `ai-${Date.now().toString(36)}`;
  if (!SAFE_ID_RE.test(rawId)) {
    return {
      ok: false,
      error: 'Trường "id" chỉ chấp nhận chữ thường, số, dấu "-" hoặc "_" (2–49 ký tự).',
    };
  }

  const light = validatePalette(obj.light, fallbackPack.light);
  const dark = validatePalette(obj.dark, fallbackPack.dark);
  if (!light || !dark) {
    return {
      ok: false,
      error: 'Màu trong "light" hoặc "dark" không hợp lệ (chỉ chấp nhận HEX #RRGGBB hoặc rgba).',
    };
  }

  let backdrop: ThemeBackdropConfig = { type: 'none' };
  if (obj.backdrop && typeof obj.backdrop === 'object') {
    const bd = obj.backdrop as Record<string, unknown>;
    if (
      bd.type === 'wallpaper' &&
      typeof bd.wallpaperKey === 'string' &&
      ALLOWED_WALLPAPER_KEYS.includes(bd.wallpaperKey as WallpaperAssetKey)
    ) {
      backdrop = {
        type: 'wallpaper',
        wallpaperKey: bd.wallpaperKey as WallpaperAssetKey,
        lightOpacity:
          typeof bd.lightOpacity === 'number'
            ? Math.max(0.15, Math.min(0.95, bd.lightOpacity))
            : 0.72,
        darkOpacity:
          typeof bd.darkOpacity === 'number'
            ? Math.max(0.1, Math.min(0.5, bd.darkOpacity))
            : 0.28,
        surfaceAlphaLight:
          typeof bd.surfaceAlphaLight === 'number'
            ? Math.max(0.68, Math.min(1, bd.surfaceAlphaLight))
            : undefined,
        surfaceAlphaDark:
          typeof bd.surfaceAlphaDark === 'number'
            ? Math.max(0.68, Math.min(1, bd.surfaceAlphaDark))
            : undefined,
      };
    } else if (
      bd.type === 'pattern' &&
      typeof bd.patternKey === 'string' &&
      ALLOWED_PATTERN_KEYS.includes(bd.patternKey as PatternAssetKey)
    ) {
      backdrop = {
        type: 'pattern',
        patternKey: bd.patternKey as PatternAssetKey,
        lightOpacity: 0.55,
        darkOpacity: 0.28,
      };
    }
  }

  const category: ThemeCategory =
    typeof obj.category === 'string' && ALLOWED_CATEGORIES.includes(obj.category as ThemeCategory)
      ? (obj.category as ThemeCategory)
      : 'ai';

  return {
    ok: true,
    pack: {
      schemaVersion: 2,
      id: rawId.startsWith('ai-') || rawId.startsWith('custom-') ? rawId : `ai-${rawId}`,
      name,
      description:
        typeof obj.description === 'string' && obj.description.trim()
          ? obj.description.trim().slice(0, 140)
          : 'Gói giao diện nhập từ JSON / AI.',
      category,
      icon: 'wand-2',
      previewSwatches: [
        isValidHexColor(light.canvas) ? light.canvas : '#f5f8fc',
        isValidHexColor(light.brandPrimary) ? light.brandPrimary : '#2f6fed',
        isValidHexColor(light.brandSoft) ? light.brandSoft : '#eef4ff',
      ],
      light,
      dark,
      backdrop,
      skin: sanitizeSkin(obj.skin, DEFAULT_SKIN_CONFIG),
      source: 'ai',
    },
  };
}
