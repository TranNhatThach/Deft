import type {
  ThemeEventWindow,
  ThemeMode,
  ThemePack,
  ThemePaletteTokens,
} from './schema';

const TOKEN_TO_CSS_VAR: Record<keyof ThemePaletteTokens, string> = {
  canvas: '--bg-canvas',
  sidebar: '--bg-sidebar',
  surface: '--bg-surface',
  subtle: '--bg-subtle',
  hairline: '--border-hairline',
  ink: '--text-primary',
  inkSecondary: '--text-secondary',
  inkMuted: '--text-muted',
  brandPrimary: '--brand-primary',
  brandHover: '--brand-hover',
  brandSoft: '--brand-soft',
  brandBorder: '--brand-border',
  brandText: '--brand-text',
  skinBorder: '--skin-border',
  skinShadow: '--skin-shadow',
};

function hexToRgbTuple(hex: string): string | null {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return null;
  const h = m[1];
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

/**
 * Checks whether `date` falls inside an annual seasonal/event window.
 * Supports year wrap-around (e.g., Winter: Nov 15 -> Feb 20).
 */
export function isDateInEventWindow(window: ThemeEventWindow, date: Date = new Date()): boolean {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  const start = window.startMonth * 100 + window.startDay;
  const end = window.endMonth * 100 + window.endDay;

  if (start <= end) {
    return md >= start && md <= end;
  }
  return md >= start || md <= end;
}

/**
 * Finds the highest-priority seasonal or event pack active for `date`.
 * Priority: 'event' packs override 'seasonal' packs when both are active.
 */
export function resolveActiveSeasonalOrEventPack(
  packs: readonly ThemePack[],
  date: Date = new Date(),
): ThemePack | null {
  const activeEvents = packs.filter(
    (p) => p.category === 'event' && p.eventWindow && isDateInEventWindow(p.eventWindow, date),
  );
  if (activeEvents.length > 0) return activeEvents[0];

  const activeSeasons = packs.filter(
    (p) => p.category === 'seasonal' && p.eventWindow && isDateInEventWindow(p.eventWindow, date),
  );
  return activeSeasons[0] ?? null;
}

/**
 * Deterministically applies Light/Dark mode, palette CSS variables, and all
 * ThemeSkin V2 data attributes onto `document.documentElement`.
 */
export function applyThemeToDocument(
  pack: ThemePack,
  mode: ThemeMode,
  options: { decorationsEnabled?: boolean; ambientFxEnabled?: boolean } = {},
): void {
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  root.dataset.themePack = pack.id;
  root.dataset.surfaceStyle = pack.skin.surfaceStyle;
  root.dataset.radiusPreset = pack.skin.radiusPreset;
  root.dataset.fontPreset = pack.skin.fontPreset;
  root.dataset.navStyle = pack.skin.navStyle;
  root.dataset.iconContainer = pack.skin.iconContainer;
  root.dataset.iconPack = pack.skin.iconPack;
  root.dataset.progressStyle = pack.skin.progressStyle;
  root.dataset.decorations = options.decorationsEnabled === false ? 'off' : 'on';
  root.dataset.ambientFx = options.ambientFxEnabled === false ? 'off' : 'on';

  const palette = mode === 'dark' ? pack.dark : pack.light;
  for (const [tokenKey, cssVar] of Object.entries(TOKEN_TO_CSS_VAR) as Array<
    [keyof ThemePaletteTokens, string]
  >) {
    const val = palette[tokenKey];
    if (val !== undefined) {
      root.style.setProperty(cssVar, val);
    } else if (tokenKey === 'skinBorder') {
      root.style.setProperty(cssVar, palette.hairline);
    } else if (tokenKey === 'skinShadow') {
      root.style.setProperty(cssVar, mode === 'dark' ? '#050811' : palette.brandBorder);
    }
  }

  const surfaceAlpha =
    mode === 'dark'
      ? (pack.backdrop.surfaceAlphaDark ?? (pack.skin.surfaceStyle === 'glass' ? 0.78 : 1))
      : (pack.backdrop.surfaceAlphaLight ?? (pack.skin.surfaceStyle === 'glass' ? 0.76 : 1));
  const surfaceRgb = hexToRgbTuple(palette.surface) ?? (mode === 'dark' ? '21, 31, 50' : '255, 255, 255');
  root.style.setProperty('--surface-alpha', String(surfaceAlpha));
  root.style.setProperty('--surface-rgb', surfaceRgb);
  root.style.setProperty('--bg-surface-glass', `rgba(${surfaceRgb}, ${surfaceAlpha})`);

  const sidebarRgb = hexToRgbTuple(palette.sidebar) ?? surfaceRgb;
  const sidebarAlpha = pack.skin.surfaceStyle === 'glass' ? 0.76 : pack.skin.surfaceStyle === 'sticker' ? 0.96 : 0.92;
  root.style.setProperty('--bg-sidebar-glass', `rgba(${sidebarRgb}, ${sidebarAlpha})`);
}
