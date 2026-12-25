/**
 * Storage helpers strictly limited to auth session refresh token and
 * non-sensitive UI preferences (theme mode, theme pack, backdrop intensity,
 * ambient FX toggle, decorations toggle, custom UI theme packs, sidebar, cookie notice).
 * Financial data (transactions, budgets, categories, goals) is NEVER stored
 * in localStorage/sessionStorage to prevent cross-user data leakage.
 */

import type { BackdropIntensity } from '@/themes/schema';

const REFRESH_TOKEN_KEY = 'deft.refresh_token';
const THEME_KEY = 'deft.ui.theme';
const THEME_PACK_KEY = 'deft.ui.theme_pack';
const BACKDROP_INTENSITY_KEY = 'deft.ui.backdrop_intensity';
const AMBIENT_FX_KEY = 'deft.ui.ambient_fx';
const DECORATIONS_KEY = 'deft.ui.decorations';
const CUSTOM_THEME_PACKS_KEY = 'deft.ui.custom_theme_packs_v2';
const SIDEBAR_KEY = 'deft.ui.sidebar_collapsed';
const COOKIE_ACK_KEY = 'deft.ui.cookie_notice_ack';
const REMINDER_PREF_KEY = 'deft.ui.daily_reminder_v1';
const THEME_OVERRIDES_KEY = 'deft.ui.theme_overrides_v1';

export type StoredThemePreference = 'light' | 'dark' | 'system';

export interface StoredThemeOverrides {
  iconPack?: 'lucide' | 'cute-svg' | 'duotone-soft';
  fontPreset?: 'inter' | 'nunito';
  wallpaperKey?: 'none' | 'winter-frost' | 'spring-blossom' | 'autumn-study' | 'cute-pastel';
}

export function getStoredThemeOverrides(): StoredThemeOverrides {
  try {
    const raw = window.localStorage.getItem(THEME_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: StoredThemeOverrides = {};
    if (
      parsed.iconPack === 'lucide' ||
      parsed.iconPack === 'cute-svg' ||
      parsed.iconPack === 'duotone-soft'
    ) {
      out.iconPack = parsed.iconPack;
    }
    if (parsed.fontPreset === 'inter' || parsed.fontPreset === 'nunito') {
      out.fontPreset = parsed.fontPreset;
    }
    if (
      parsed.wallpaperKey === 'none' ||
      parsed.wallpaperKey === 'winter-frost' ||
      parsed.wallpaperKey === 'spring-blossom' ||
      parsed.wallpaperKey === 'autumn-study' ||
      parsed.wallpaperKey === 'cute-pastel'
    ) {
      out.wallpaperKey = parsed.wallpaperKey;
    }
    return out;
  } catch {
    return {};
  }
}

export function setStoredThemeOverrides(overrides: StoredThemeOverrides): void {
  try {
    if (Object.keys(overrides).length === 0) {
      window.localStorage.removeItem(THEME_OVERRIDES_KEY);
    } else {
      window.localStorage.setItem(THEME_OVERRIDES_KEY, JSON.stringify(overrides));
    }
  } catch {
    // Ignore quota/access errors
  }
}

export interface StoredReminderPrefs {
  enabled: boolean;
  time: string; // HH:MM
  lastFiredDate?: string;
}

export function getStoredReminderPrefs(): StoredReminderPrefs {
  try {
    const raw = window.localStorage.getItem(REMINDER_PREF_KEY);
    if (!raw) return { enabled: false, time: '21:00' };
    const parsed = JSON.parse(raw) as Partial<StoredReminderPrefs>;
    return {
      enabled: Boolean(parsed.enabled),
      time: typeof parsed.time === 'string' && /^\d{2}:\d{2}$/.test(parsed.time) ? parsed.time : '21:00',
      lastFiredDate: typeof parsed.lastFiredDate === 'string' ? parsed.lastFiredDate : undefined,
    };
  } catch {
    return { enabled: false, time: '21:00' };
  }
}

export function setStoredReminderPrefs(prefs: StoredReminderPrefs): void {
  try {
    window.localStorage.setItem(REMINDER_PREF_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota/access errors
  }
}

export function getStoredRefreshToken(): string | null {
  try {
    return window.sessionStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredRefreshToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(REFRESH_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  } catch {
    // Storage unavailable (private mode / restricted context)
  }
}

export function getStoredTheme(): StoredThemePreference | null {
  try {
    const val = window.localStorage.getItem(THEME_KEY);
    return val === 'dark' || val === 'light' || val === 'system' ? val : null;
  } catch {
    return null;
  }
}

export function setStoredTheme(theme: StoredThemePreference): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore quota/access errors
  }
}

export function getStoredThemePackSelection(): string | null {
  try {
    const val = window.localStorage.getItem(THEME_PACK_KEY);
    return val && val.trim().length > 0 ? val.trim() : null;
  } catch {
    return null;
  }
}

export function setStoredThemePackSelection(packId: string): void {
  try {
    window.localStorage.setItem(THEME_PACK_KEY, packId);
  } catch {
    // Ignore quota/access errors
  }
}

export function getStoredBackdropIntensity(): BackdropIntensity | null {
  try {
    const val = window.localStorage.getItem(BACKDROP_INTENSITY_KEY);
    return val === 'off' || val === 'subtle' || val === 'vivid' ? val : null;
  } catch {
    return null;
  }
}

export function setStoredBackdropIntensity(intensity: BackdropIntensity): void {
  try {
    window.localStorage.setItem(BACKDROP_INTENSITY_KEY, intensity);
  } catch {
    // Ignore quota/access errors
  }
}

export function getStoredAmbientFxEnabled(): boolean {
  try {
    const val = window.localStorage.getItem(AMBIENT_FX_KEY);
    return val === null ? true : val === '1';
  } catch {
    return true;
  }
}

export function setStoredAmbientFxEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(AMBIENT_FX_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore quota/access errors
  }
}

export function getStoredDecorationsEnabled(): boolean {
  try {
    const val = window.localStorage.getItem(DECORATIONS_KEY);
    return val === null ? true : val === '1';
  } catch {
    return true;
  }
}

export function setStoredDecorationsEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(DECORATIONS_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore quota/access errors
  }
}

export function getStoredCustomThemePacksRaw(): unknown[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_THEME_PACKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function setStoredCustomThemePacksRaw(packs: unknown[]): void {
  try {
    window.localStorage.setItem(CUSTOM_THEME_PACKS_KEY, JSON.stringify(packs.slice(0, 12)));
  } catch {
    // Ignore quota/access errors
  }
}

export function getStoredSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_KEY) === '1';
  } catch {
    return false;
  }
}

export function setStoredSidebarCollapsed(collapsed: boolean): void {
  try {
    window.localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
  } catch {
    // Ignore quota/access errors
  }
}

export function getCookieNoticeAck(): boolean {
  try {
    return window.localStorage.getItem(COOKIE_ACK_KEY) === '1';
  } catch {
    return false;
  }
}

export function setCookieNoticeAck(): void {
  try {
    window.localStorage.setItem(COOKIE_ACK_KEY, '1');
  } catch {
    // Ignore quota/access errors
  }
}
