/**
 * DEFT Modular Theme Skin V2 Contract
 *
 * Full-skin 3-phase architecture:
 * - Phase 1 (Token Skin): surfaceStyle, radiusPreset, fontPreset, navStyle,
 *   iconContainer, progressStyle, chartColors, frosted surface alpha.
 * - Phase 2 (Slot Decorations & Ambient FX): frameDecoration, logoAccessory,
 *   ambientFx, celebrationFx, greeting.
 * - Phase 3 (Expressive Assets): cute-svg iconPack, progressThumb mascot,
 *   heroMascot, emptyArt, goalArt (0% -> 50% -> 100%), mobile/desktop wallpapers.
 *
 * Protected financial semantics (safe/caution/warning/severe/exceeded) remain
 * strictly outside theme overrides so alert readability is never compromised.
 */

export type ThemeMode = 'light' | 'dark';

export type ThemeCategory = 'default' | 'seasonal' | 'event' | 'curated' | 'ai';

export type BackdropIntensity = 'off' | 'subtle' | 'vivid';

export type WallpaperAssetKey =
  | 'winter-frost'
  | 'spring-blossom'
  | 'autumn-study'
  | 'cute-pastel';

export type MobileWallpaperAssetKey = 'winter-frost-mobile' | 'cute-pastel-mobile';

export type PatternAssetKey = 'dots' | 'snowflakes' | 'grid';

// Phase 1: Token Skin
export type SurfaceStyle = 'clean' | 'sticker' | 'glass' | 'notebook';
export type RadiusPreset = 'modern' | 'bubbly';
export type FontPreset = 'inter' | 'nunito';
export type NavStyle = 'docked' | 'floating';
export type IconContainerStyle = 'soft' | 'sticker' | 'round';
export type ProgressStyle = 'solid' | 'striped';

// Phase 2: Decorations & Ambient FX
export type FrameDecoration = 'none' | 'snow-cap' | 'cute-ears' | 'spring-petal' | 'autumn-leaf';
export type LogoAccessory = 'none' | 'snowflake' | 'cat-ears' | 'blossom' | 'leaf';
export type AmbientFxType = 'none' | 'snow' | 'petals' | 'sparkles' | 'bubbles';
export type CelebrationFxType = 'none' | 'hearts' | 'snow' | 'petals' | 'confetti';

// Phase 3: Expressive Illustrated Assets
export type IconPackType = 'lucide' | 'cute-svg' | 'duotone-soft';
export type ProgressThumbType = 'none' | 'snowflake' | 'cat' | 'blossom' | 'leaf';
export type MascotKey = 'none' | 'cat' | 'snowman' | 'blossom' | 'fox' | 'sprout';
export type GoalArtStyle = 'bar' | 'jar' | 'plant' | 'snowman';

export interface ThemePaletteTokens {
  canvas: string;
  sidebar: string;
  surface: string;
  subtle: string;
  hairline: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  brandPrimary: string;
  brandHover: string;
  brandSoft: string;
  brandBorder: string;
  brandText: string;
  /** Optional sticker/shadow accent used in surfaceStyle='sticker' */
  skinBorder?: string;
  skinShadow?: string;
}

export interface ThemeBackdropConfig {
  type: 'none' | 'pattern' | 'wallpaper';
  wallpaperKey?: WallpaperAssetKey;
  mobileWallpaperKey?: MobileWallpaperAssetKey;
  patternKey?: PatternAssetKey;
  /** Default opacity in subtle mode (0..0.95) */
  lightOpacity?: number;
  darkOpacity?: number;
  /** Surface translucency override for glass/frosted themes (0.7..1) */
  surfaceAlphaLight?: number;
  surfaceAlphaDark?: number;
}

export interface ThemeSkinConfig {
  surfaceStyle: SurfaceStyle;
  radiusPreset: RadiusPreset;
  fontPreset: FontPreset;
  navStyle: NavStyle;
  iconContainer: IconContainerStyle;
  iconPack: IconPackType;
  progressStyle: ProgressStyle;
  progressThumb: ProgressThumbType;
  frameDecoration: FrameDecoration;
  logoAccessory: LogoAccessory;
  ambientFx: AmbientFxType;
  celebrationFx: CelebrationFxType;
  heroMascot: MascotKey;
  emptyArt: MascotKey;
  goalArt: GoalArtStyle;
  chartColors: readonly string[];
  greeting?: string;
}

export interface ThemeEventWindow {
  /** 1-12 */
  startMonth: number;
  /** 1-31 */
  startDay: number;
  /** 1-12 */
  endMonth: number;
  /** 1-31 */
  endDay: number;
  /** Short badge label shown during the active window */
  badgeLabel: string;
}

export interface ThemePack {
  schemaVersion: 2;
  id: string;
  name: string;
  description: string;
  category: ThemeCategory;
  icon: string;
  /** Optional seasonal or event activation window */
  eventWindow?: ThemeEventWindow;
  /** 3 swatch hex colors for quick visual preview */
  previewSwatches: [string, string, string];
  light: ThemePaletteTokens;
  dark: ThemePaletteTokens;
  backdrop: ThemeBackdropConfig;
  skin: ThemeSkinConfig;
  /** Optional metadata for AI-generated or user-authored packs */
  source?: 'builtin' | 'custom' | 'ai';
}

export interface AiThemeGeneratorAdapter {
  generateThemePack(prompt: string): Promise<ThemePack>;
}
