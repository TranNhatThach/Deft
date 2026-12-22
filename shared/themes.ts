/**
 * DEFT Shared Cross-Platform ThemeSkin V2 Tokens
 * Single source of truth consumed by BOTH web-deft and mobile-deft.
 * Contains zero platform-specific asset imports (pure JSON-serializable metadata).
 */

export type SharedThemeMode = 'light' | 'dark';
export type SharedThemePackId =
  | 'winter-frost'
  | 'cute-pastel'
  | 'spring-blossom'
  | 'autumn-study'
  | 'campus-mint'
  | 'soft-blue';

export const DEFAULT_THEME_MODE: SharedThemeMode = 'light';
export const DEFAULT_THEME_PACK_ID: SharedThemePackId = 'soft-blue';

export interface SharedThemePalette {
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
  skinBorder: string;
  skinShadow: string;
}

export interface SharedThemeSummary {
  id: SharedThemePackId;
  name: string;
  shortLabel: string;
  category: 'default' | 'seasonal' | 'event' | 'curated';
  icon: string;
  surfaceStyle: 'clean' | 'sticker' | 'glass' | 'notebook';
  radiusPreset: 'modern' | 'bubbly';
  previewSwatches: [string, string, string];
  greeting?: string;
  light: SharedThemePalette;
  dark: SharedThemePalette;
}

export const SHARED_THEME_PACKS: readonly SharedThemeSummary[] = [
  {
    id: 'winter-frost',
    name: 'Mùa Đông · Kính Mờ',
    shortLabel: 'Mùa Đông',
    category: 'seasonal',
    icon: 'snowflake',
    surfaceStyle: 'glass',
    radiusPreset: 'bubbly',
    previewSwatches: ['#dcebfb', '#2563eb', '#e0f2fe'],
    greeting: 'Trời lạnh nhớ giữ ấm và giữ ví thật tốt nhé!',
    light: {
      canvas: '#e7f1fc',
      sidebar: '#e4effc',
      surface: '#ffffff',
      subtle: '#e9f2fc',
      hairline: '#cfe2f7',
      ink: '#0f172a',
      inkSecondary: '#3b4f6b',
      inkMuted: '#4c607c',
      brandPrimary: '#2563eb',
      brandHover: '#1d4ed8',
      brandSoft: '#e4f0ff',
      brandBorder: '#a9cdfc',
      brandText: '#1d4ed8',
      skinBorder: '#ffffff',
      skinShadow: '#b9d5f8',
    },
    dark: {
      canvas: '#081224',
      sidebar: '#0d192f',
      surface: '#13223b',
      subtle: '#1a2d4d',
      hairline: '#284169',
      ink: '#f8fafc',
      inkSecondary: '#a9bedc',
      inkMuted: '#94accb',
      brandPrimary: '#2563eb',
      brandHover: '#1d4ed8',
      brandSoft: 'rgba(59, 130, 246, 0.2)',
      brandBorder: 'rgba(147, 197, 253, 0.35)',
      brandText: '#93c5fd',
      skinBorder: 'rgba(147, 197, 253, 0.26)',
      skinShadow: '#040914',
    },
  },
  {
    id: 'cute-pastel',
    name: 'Cute Pastel · Sticker',
    shortLabel: 'Cute Pastel',
    category: 'curated',
    icon: 'heart',
    surfaceStyle: 'sticker',
    radiusPreset: 'bubbly',
    previewSwatches: ['#fce7f3', '#d6336c', '#ede9fe'],
    greeting: 'Hôm nay chi tiêu dễ thương và tiết kiệm nhé!',
    light: {
      canvas: '#fff3f8',
      sidebar: '#ffeef6',
      surface: '#ffffff',
      subtle: '#fceef5',
      hairline: '#f5c2d9',
      ink: '#3a2234',
      inkSecondary: '#66435d',
      inkMuted: '#6f4c67',
      brandPrimary: '#d6336c',
      brandHover: '#be265b',
      brandSoft: '#ffe4ef',
      brandBorder: '#f3a4c4',
      brandText: '#a61e4d',
      skinBorder: '#e89ec0',
      skinShadow: '#f5bfd8',
    },
    dark: {
      canvas: '#1a1020',
      sidebar: '#22142b',
      surface: '#2a1a35',
      subtle: '#352242',
      hairline: '#523466',
      ink: '#fdf4f9',
      inkSecondary: '#d1b7d9',
      inkMuted: '#b79cc2',
      brandPrimary: '#d6336c',
      brandHover: '#be265b',
      brandSoft: 'rgba(244, 114, 182, 0.2)',
      brandBorder: 'rgba(249, 168, 212, 0.38)',
      brandText: '#f9a8d4',
      skinBorder: '#7c4d94',
      skinShadow: '#0d0612',
    },
  },
  {
    id: 'spring-blossom',
    name: 'Mùa Xuân · Sắc Đào / Tết',
    shortLabel: 'Xuân / Tết',
    category: 'event',
    icon: 'gift',
    surfaceStyle: 'glass',
    radiusPreset: 'bubbly',
    previewSwatches: ['#fdf2f4', '#c83e63', '#ffe4ea'],
    greeting: 'Chúc một năm mới dư dả và chạm mọi mục tiêu!',
    light: {
      canvas: '#fdf2f4',
      sidebar: '#fbedef',
      surface: '#ffffff',
      subtle: '#fae8ec',
      hairline: '#f2cfd7',
      ink: '#2d1822',
      inkSecondary: '#5f4250',
      inkMuted: '#694c5a',
      brandPrimary: '#c83e63',
      brandHover: '#ad2f51',
      brandSoft: '#fce7ee',
      brandBorder: '#f2b8c8',
      brandText: '#a02648',
      skinBorder: '#f3c3d0',
      skinShadow: '#f5cfd8',
    },
    dark: {
      canvas: '#161018',
      sidebar: '#1c1420',
      surface: '#231a28',
      subtle: '#2d2234',
      hairline: '#45324e',
      ink: '#faf7fb',
      inkSecondary: '#c1b0c9',
      inkMuted: '#ae9bb8',
      brandPrimary: '#c83e63',
      brandHover: '#ae2f52',
      brandSoft: 'rgba(200, 62, 99, 0.2)',
      brandBorder: 'rgba(244, 155, 180, 0.34)',
      brandText: '#f7a5bc',
      skinBorder: '#5d3e69',
      skinShadow: '#0b070d',
    },
  },
  {
    id: 'autumn-study',
    name: 'Mùa Thu · Sổ Tay',
    shortLabel: 'Mùa Thu',
    category: 'seasonal',
    icon: 'bookOpen',
    surfaceStyle: 'notebook',
    radiusPreset: 'modern',
    previewSwatches: ['#faf5ec', '#3d56b2', '#f3e5cf'],
    greeting: 'Ghi chép gọn gàng như một cuốn sổ tay mùa thu.',
    light: {
      canvas: '#faf5ec',
      sidebar: '#f5ede0',
      surface: '#fffdfa',
      subtle: '#f3ebe0',
      hairline: '#d9c9b2',
      ink: '#261f1a',
      inkSecondary: '#594c42',
      inkMuted: '#66584d',
      brandPrimary: '#3d56b2',
      brandHover: '#304596',
      brandSoft: '#eef1fb',
      brandBorder: '#c2ccf2',
      brandText: '#2c418f',
      skinBorder: '#cbb596',
      skinShadow: '#e6d8c3',
    },
    dark: {
      canvas: '#141210',
      sidebar: '#1b1815',
      surface: '#221e1a',
      subtle: '#2d2822',
      hairline: '#453d34',
      ink: '#f8f5f0',
      inkSecondary: '#c2b6a8',
      inkMuted: '#ab9e8f',
      brandPrimary: '#3d56b2',
      brandHover: '#304596',
      brandSoft: 'rgba(99, 125, 219, 0.2)',
      brandBorder: 'rgba(149, 169, 240, 0.32)',
      brandText: '#a5b7f7',
      skinBorder: '#574c40',
      skinShadow: '#0a0806',
    },
  },
  {
    id: 'campus-mint',
    name: 'Campus Mint · Tập Trung',
    shortLabel: 'Campus Mint',
    category: 'curated',
    icon: 'target',
    surfaceStyle: 'clean',
    radiusPreset: 'bubbly',
    previewSwatches: ['#f1faf8', '#0e7468', '#d9f2ec'],
    greeting: 'Mỗi khoản tiết kiệm nhỏ đều giúp cây mục tiêu lớn dần.',
    light: {
      canvas: '#f1faf8',
      sidebar: '#e8f5f2',
      surface: '#ffffff',
      subtle: '#e6f4f0',
      hairline: '#c9e5de',
      ink: '#0f1f1c',
      inkSecondary: '#415c57',
      inkMuted: '#4c6963',
      brandPrimary: '#0e7468',
      brandHover: '#0a5e54',
      brandSoft: '#e2f6f2',
      brandBorder: '#a6dcd2',
      brandText: '#0a5e54',
      skinBorder: '#a7dbd0',
      skinShadow: '#ccebe4',
    },
    dark: {
      canvas: '#091514',
      sidebar: '#0e1e1c',
      surface: '#132725',
      subtle: '#1a3330',
      hairline: '#244541',
      ink: '#f2fbf9',
      inkSecondary: '#9cc2bc',
      inkMuted: '#8eb5af',
      brandPrimary: '#0e7468',
      brandHover: '#0a5e54',
      brandSoft: 'rgba(20, 184, 166, 0.18)',
      brandBorder: 'rgba(94, 234, 212, 0.3)',
      brandText: '#7ee6d7',
      skinBorder: '#2a5a54',
      skinShadow: '#040a09',
    },
  },
  {
    id: 'soft-blue',
    name: 'DEFT Soft Blue (Cổ điển)',
    shortLabel: 'Soft Blue',
    category: 'default',
    icon: 'wallet',
    surfaceStyle: 'clean',
    radiusPreset: 'modern',
    previewSwatches: ['#f5f8fc', '#2f6fed', '#eef4ff'],
    light: {
      canvas: '#f5f8fc',
      sidebar: '#f0f5fb',
      surface: '#ffffff',
      subtle: '#eff4fb',
      hairline: '#e2eaf4',
      ink: '#0f172a',
      inkSecondary: '#475569',
      inkMuted: '#52627a',
      brandPrimary: '#2f6fed',
      brandHover: '#245cd4',
      brandSoft: '#eef4ff',
      brandBorder: '#c7d9fc',
      brandText: '#2155c4',
      skinBorder: '#e2eaf4',
      skinShadow: '#dbe6f5',
    },
    dark: {
      canvas: '#0b1120',
      sidebar: '#101828',
      surface: '#151f32',
      subtle: '#1d293e',
      hairline: '#27354f',
      ink: '#f8fafc',
      inkSecondary: '#9fb0c9',
      inkMuted: '#94a7c4',
      brandPrimary: '#2f6fed',
      brandHover: '#245cd4',
      brandSoft: 'rgba(79, 134, 247, 0.14)',
      brandBorder: 'rgba(114, 161, 255, 0.3)',
      brandText: '#93bbfd',
      skinBorder: '#27354f',
      skinShadow: '#050811',
    },
  },
];

/**
 * Safely maps a stored/remote pack ID to a built-in shared pack ID.
 * Returns null for 'auto', unknown IDs, or web-only custom AI pack IDs.
 */
export function resolveSharedThemePackId(value?: string | null): SharedThemePackId | null {
  if (!value || value === 'auto') return null;
  return SHARED_THEME_PACKS.some((pack) => pack.id === value)
    ? (value as SharedThemePackId)
    : null;
}
