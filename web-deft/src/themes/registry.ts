import {
  DEFAULT_THEME_PACK_ID,
  SHARED_THEME_PACKS,
  type SharedThemePackId,
} from '@shared/themes';
import winterFrostWallpaper from '@/assets/themes/winter-frost.webp';
import winterFrostMobileWallpaper from '@/assets/themes/winter-frost-mobile.webp';
import springBlossomWallpaper from '@/assets/themes/spring-blossom.webp';
import autumnStudyWallpaper from '@/assets/themes/autumn-study.webp';
import cutePastelWallpaper from '@/assets/themes/cute-pastel.webp';
import cutePastelMobileWallpaper from '@/assets/themes/cute-pastel-mobile.webp';
import type {
  MobileWallpaperAssetKey,
  ThemeBackdropConfig,
  ThemeEventWindow,
  ThemePack,
  ThemeSkinConfig,
  WallpaperAssetKey,
} from './schema';

export const WALLPAPER_ASSETS: Record<WallpaperAssetKey, string> = {
  'winter-frost': winterFrostWallpaper,
  'spring-blossom': springBlossomWallpaper,
  'autumn-study': autumnStudyWallpaper,
  'cute-pastel': cutePastelWallpaper,
};

export const MOBILE_WALLPAPER_ASSETS: Record<MobileWallpaperAssetKey, string> = {
  'winter-frost-mobile': winterFrostMobileWallpaper,
  'cute-pastel-mobile': cutePastelMobileWallpaper,
};

export const WALLPAPER_LABELS: Record<WallpaperAssetKey | 'none', string> = {
  none: 'Không dùng hình nền',
  'cute-pastel': 'Cute Pastel · Mây & Sao',
  'winter-frost': 'Mùa Đông · Winter Frost',
  'spring-blossom': 'Mùa Xuân · Hoa Đào / Tết',
  'autumn-study': 'Mùa Thu · Tự Học',
};

export const DEFAULT_PACK_ID: SharedThemePackId = DEFAULT_THEME_PACK_ID;

interface WebThemeExtension {
  description: string;
  icon: string;
  eventWindow?: ThemeEventWindow;
  backdrop: ThemeBackdropConfig;
  skin: Omit<ThemeSkinConfig, 'surfaceStyle' | 'radiusPreset' | 'greeting'>;
}

/**
 * Web-only rich skin metadata (wallpapers, ambient FX, mascots, fonts).
 * Colors, names, categories, surfaceStyle, radiusPreset, previewSwatches, and
 * greetings are strictly inherited from @shared/themes (single source of truth).
 */
const WEB_THEME_EXTENSIONS: Record<SharedThemePackId, WebThemeExtension> = {
  'winter-frost': {
    description:
      'Kính mờ trong suốt lộ đồi tuyết mùa đông, tuyết rơi nhẹ, mũ tuyết góc thẻ và người tuyết đồng hành.',
    icon: 'snowflake',
    eventWindow: {
      startMonth: 11,
      startDay: 15,
      endMonth: 2,
      endDay: 20,
      badgeLabel: 'Mùa Đông',
    },
    backdrop: {
      type: 'wallpaper',
      wallpaperKey: 'winter-frost',
      mobileWallpaperKey: 'winter-frost-mobile',
      lightOpacity: 0.88,
      darkOpacity: 0.3,
      surfaceAlphaLight: 0.78,
      surfaceAlphaDark: 0.76,
    },
    skin: {
      fontPreset: 'nunito',
      navStyle: 'floating',
      iconContainer: 'round',
      iconPack: 'cute-svg',
      progressStyle: 'striped',
      progressThumb: 'snowflake',
      frameDecoration: 'snow-cap',
      logoAccessory: 'snowflake',
      ambientFx: 'snow',
      celebrationFx: 'snow',
      heroMascot: 'snowman',
      emptyArt: 'snowman',
      goalArt: 'snowman',
      chartColors: ['#2563eb', '#0ea5e9', '#38bdf8', '#6366f1', '#14b8a6', '#818cf8', '#0284c7', '#64748b'],
    },
  },
  'cute-pastel': {
    description:
      'Viền nét đậm kiểu sticker, bóng đổ cứng, font tròn Nunito, icon màu dễ thương, mèo mascot & sao lấp lánh.',
    icon: 'sparkles',
    backdrop: {
      type: 'wallpaper',
      wallpaperKey: 'cute-pastel',
      mobileWallpaperKey: 'cute-pastel-mobile',
      lightOpacity: 0.9,
      darkOpacity: 0.28,
      surfaceAlphaLight: 0.92,
      surfaceAlphaDark: 0.88,
    },
    skin: {
      fontPreset: 'nunito',
      navStyle: 'floating',
      iconContainer: 'sticker',
      iconPack: 'cute-svg',
      progressStyle: 'striped',
      progressThumb: 'cat',
      frameDecoration: 'cute-ears',
      logoAccessory: 'cat-ears',
      ambientFx: 'sparkles',
      celebrationFx: 'hearts',
      heroMascot: 'cat',
      emptyArt: 'cat',
      goalArt: 'jar',
      chartColors: ['#db2777', '#8b5cf6', '#38bdf8', '#f59e0b', '#fb7185', '#34d399', '#a78bfa', '#f472b6'],
    },
  },
  'spring-blossom': {
    description:
      'Cánh hoa đào bay nhẹ, thẻ kính mờ ấm áp, font Nunito tròn dịu và chậu cây nảy mầm theo mục tiêu.',
    icon: 'flower-2',
    eventWindow: {
      startMonth: 1,
      startDay: 20,
      endMonth: 3,
      endDay: 15,
      badgeLabel: 'Sự kiện Xuân / Tết',
    },
    backdrop: {
      type: 'wallpaper',
      wallpaperKey: 'spring-blossom',
      lightOpacity: 0.85,
      darkOpacity: 0.25,
      surfaceAlphaLight: 0.8,
      surfaceAlphaDark: 0.78,
    },
    skin: {
      fontPreset: 'nunito',
      navStyle: 'floating',
      iconContainer: 'round',
      iconPack: 'cute-svg',
      progressStyle: 'striped',
      progressThumb: 'blossom',
      frameDecoration: 'spring-petal',
      logoAccessory: 'blossom',
      ambientFx: 'petals',
      celebrationFx: 'petals',
      heroMascot: 'blossom',
      emptyArt: 'blossom',
      goalArt: 'plant',
      chartColors: ['#e11d48', '#f59e0b', '#ec4899', '#10b981', '#8b5cf6', '#fb7185', '#f97316', '#0ea5e9'],
    },
  },
  'autumn-study': {
    description:
      'Phong cách sổ tay bullet-journal với viền nét đứt, tông kem ấm áp và cáo nhỏ đồng hành học kỳ.',
    icon: 'leaf',
    eventWindow: {
      startMonth: 9,
      startDay: 1,
      endMonth: 11,
      endDay: 14,
      badgeLabel: 'Mùa Thu',
    },
    backdrop: {
      type: 'wallpaper',
      wallpaperKey: 'autumn-study',
      lightOpacity: 0.86,
      darkOpacity: 0.24,
      surfaceAlphaLight: 0.88,
      surfaceAlphaDark: 0.84,
    },
    skin: {
      fontPreset: 'nunito',
      navStyle: 'docked',
      iconContainer: 'soft',
      iconPack: 'cute-svg',
      progressStyle: 'striped',
      progressThumb: 'leaf',
      frameDecoration: 'autumn-leaf',
      logoAccessory: 'leaf',
      ambientFx: 'petals',
      celebrationFx: 'confetti',
      heroMascot: 'fox',
      emptyArt: 'fox',
      goalArt: 'plant',
      chartColors: ['#d97706', '#3d56b2', '#059669', '#ea580c', '#7c3aed', '#b45309', '#0284c7', '#65a30d'],
    },
  },
  'campus-mint': {
    description:
      'Tông xanh ngọc dịu mắt, nền chấm bi siêu mảnh và chậu cây mục tiêu phát triển theo từng %.',
    icon: 'palette',
    backdrop: {
      type: 'pattern',
      patternKey: 'dots',
      lightOpacity: 0.65,
      darkOpacity: 0.3,
    },
    skin: {
      fontPreset: 'inter',
      navStyle: 'floating',
      iconContainer: 'round',
      iconPack: 'lucide',
      progressStyle: 'solid',
      progressThumb: 'leaf',
      frameDecoration: 'none',
      logoAccessory: 'leaf',
      ambientFx: 'bubbles',
      celebrationFx: 'confetti',
      heroMascot: 'sprout',
      emptyArt: 'sprout',
      goalArt: 'plant',
      chartColors: ['#0e7468', '#0284c7', '#10b981', '#f59e0b', '#6366f1', '#14b8a6', '#84cc16', '#64748b'],
    },
  },
  'soft-blue': {
    description:
      'Giao diện tài chính tối giản nguyên bản: Inter sắc nét, viền mảnh 1px, icon Lucide, không họa tiết.',
    icon: 'layers',
    backdrop: {
      type: 'none',
    },
    skin: {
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
      chartColors: ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#6366f1', '#ec4899', '#14b8a6', '#f97316'],
    },
  },
};

export const BUILTIN_THEME_PACKS: readonly ThemePack[] = SHARED_THEME_PACKS.map((shared) => {
  const ext = WEB_THEME_EXTENSIONS[shared.id];
  return {
    schemaVersion: 2,
    id: shared.id,
    name: shared.name,
    description: ext.description,
    category: shared.category,
    icon: ext.icon,
    ...(ext.eventWindow ? { eventWindow: ext.eventWindow } : {}),
    previewSwatches: [...shared.previewSwatches] as [string, string, string],
    light: { ...shared.light },
    dark: { ...shared.dark },
    backdrop: ext.backdrop,
    skin: {
      surfaceStyle: shared.surfaceStyle,
      radiusPreset: shared.radiusPreset,
      ...ext.skin,
      ...(shared.greeting ? { greeting: shared.greeting } : {}),
    },
    source: 'builtin',
  };
});

export function getDefaultThemePack(): ThemePack {
  return BUILTIN_THEME_PACKS.find((p) => p.id === DEFAULT_PACK_ID) ?? BUILTIN_THEME_PACKS[0];
}

export const AI_THEME_PROMPT_TEMPLATE = `Hãy tạo một gói giao diện JSON ThemeSkin V2 hợp lệ cho ứng dụng tài chính DEFT (chỉ trả về JSON thuần, không markdown):
{
  "name": "Tên giao diện (2-48 ký tự)",
  "description": "Mô tả ngắn phong cách giao diện",
  "primaryHex": "#D6336C",
  "wallpaperKey": "cute-pastel",
  "surfaceStyle": "sticker",
  "fontPreset": "nunito",
  "ambientFx": "sparkles",
  "iconPack": "cute-svg",
  "heroMascot": "cat"
}
Giá trị hợp lệ:
- wallpaperKey: "cute-pastel" | "winter-frost" | "spring-blossom" | "autumn-study"
- surfaceStyle: "clean" | "sticker" | "glass" | "notebook"
- fontPreset: "inter" | "nunito"
- ambientFx: "none" | "snow" | "petals" | "sparkles" | "bubbles"
- iconPack: "lucide" | "cute-svg"
- heroMascot: "none" | "cat" | "snowman" | "blossom" | "fox" | "sprout"`;
