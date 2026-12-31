import type { ThemePack } from './schema';

export type StoreTier = 'free' | 'plus' | 'limited' | 'community' | 'custom';

export interface ThemeStoreMeta {
  tier: StoreTier;
  priceLabel: string;
  badgeText?: string;
  tagline: string;
  highlights: string[];
  betaFreeTrial: boolean;
  featuredOrder: number;
}

const BUILTIN_STORE_META: Record<string, ThemeStoreMeta> = {
  'cute-pastel': {
    tier: 'limited',
    priceLabel: '19.000 đ',
    badgeText: 'Phổ biến',
    tagline: 'Sticker pastel dễ thương & mèo mascot đồng hành',
    highlights: ['Viền Sticker', 'Font Nunito tròn', 'Mèo Mascot'],
    betaFreeTrial: true,
    featuredOrder: 1,
  },
  'winter-frost': {
    tier: 'plus',
    priceLabel: 'DEFT Plus',
    badgeText: 'Theo mùa',
    tagline: 'Kính mờ đồi tuyết & hiệu ứng tuyết rơi dịu mắt',
    highlights: ['Kính mờ Glass', 'Tuyết rơi nhẹ', 'Người tuyết'],
    betaFreeTrial: true,
    featuredOrder: 2,
  },
  'spring-blossom': {
    tier: 'plus',
    priceLabel: 'DEFT Plus',
    badgeText: 'Sự kiện Tết',
    tagline: 'Hoa đào rơi nhẹ & sắc xuân ấm áp',
    highlights: ['Kính mờ ấm', 'Cánh hoa rơi', 'Mầm hoa đào'],
    betaFreeTrial: true,
    featuredOrder: 3,
  },
  'autumn-study': {
    tier: 'plus',
    priceLabel: 'DEFT Plus',
    badgeText: 'Học kỳ mới',
    tagline: 'Sổ tay bullet-journal kem ấm & cáo nhỏ tự học',
    highlights: ['Viền sổ tay', 'Cáo nhỏ Mascot', 'Lá thu nhẹ'],
    betaFreeTrial: true,
    featuredOrder: 4,
  },
  'campus-mint': {
    tier: 'free',
    priceLabel: 'Miễn phí',
    badgeText: 'Sinh viên',
    tagline: 'Xanh ngọc dịu mắt, nhẹ gọn cho học tập',
    highlights: ['Chấm bi mảnh', 'Tương phản cao', 'Mầm tiết kiệm'],
    betaFreeTrial: false,
    featuredOrder: 5,
  },
  'soft-blue': {
    tier: 'free',
    priceLabel: 'Miễn phí',
    badgeText: 'Mặc định',
    tagline: 'Tối giản tài chính chuẩn mực, siêu gọn sắc nét',
    highlights: ['Inter sắc nét', 'Lucide chuẩn', 'Tối ưu đọc số'],
    betaFreeTrial: false,
    featuredOrder: 6,
  },
};

export function getThemeStoreMeta(pack: ThemePack): ThemeStoreMeta {
  if (Object.prototype.hasOwnProperty.call(BUILTIN_STORE_META, pack.id)) {
    return BUILTIN_STORE_META[pack.id];
  }

  if (pack.source === 'custom' || pack.source === 'ai') {
    return {
      tier: 'custom',
      priceLabel: 'Tự tạo',
      badgeText: pack.source === 'ai' ? 'AI Studio' : 'Cá nhân',
      tagline: pack.description || 'Gói giao diện tùy chỉnh của riêng bạn.',
      highlights: [
        pack.skin.surfaceStyle === 'sticker'
          ? 'Viền Sticker'
          : pack.skin.surfaceStyle === 'glass'
            ? 'Kính mờ Glass'
            : pack.skin.surfaceStyle === 'notebook'
              ? 'Viền sổ tay'
              : 'Phẳng sạch',
        pack.skin.fontPreset === 'nunito' ? 'Font Nunito tròn' : 'Font Inter',
        'Chuẩn WCAG AA',
      ],
      betaFreeTrial: false,
      featuredOrder: 50,
    };
  }

  return {
    tier: 'community',
    priceLabel: 'Cộng đồng',
    badgeText: 'Mới phát hành',
    tagline: pack.description || 'Giao diện mới phát hành từ DEFT.',
    highlights: [
      pack.skin.fontPreset === 'nunito' ? 'Font Nunito tròn' : 'Font Inter',
      pack.skin.iconPack === 'cute-svg' ? 'Icon Cute SVG' : 'Lucide chuẩn',
      'Zero Deploy',
    ],
    betaFreeTrial: false,
    featuredOrder: 10,
  };
}

export function sortPacksForStore(packs: readonly ThemePack[]): ThemePack[] {
  return [...packs].sort(
    (a, b) => getThemeStoreMeta(a).featuredOrder - getThemeStoreMeta(b).featuredOrder,
  );
}
