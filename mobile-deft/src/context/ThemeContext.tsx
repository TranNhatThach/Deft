/**
 * ThemeContext — Light / Dark + Shared ThemeSkin V2 Pack provider.
 * Consumes DEFAULT_THEME_MODE, DEFAULT_THEME_PACK_ID, and SHARED_THEME_PACKS
 * from shared/themes.ts (single source of truth shared with web-deft).
 */
import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_THEME_MODE,
  DEFAULT_THEME_PACK_ID,
  SHARED_THEME_PACKS,
  resolveSharedThemePackId,
  type SharedThemePackId,
  type SharedThemeSummary,
} from '../../../shared/themes';
import type { UserUiPreferences } from '../../../shared/types';
import { DARK_COLORS, LIGHT_COLORS, ThemeColors } from '../constants/theme';

export type ThemeMode = 'light' | 'dark';

const MODE_STORAGE_KEY = 'theme_mode';
const PACK_STORAGE_KEY = 'theme_pack_id';

export interface PendingThemeSync {
  seq: number;
  patch: Pick<UserUiPreferences, 'theme' | 'packSelection'>;
}

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  packId: SharedThemePackId;
  activePack: SharedThemeSummary;
  packs: readonly SharedThemeSummary[];
  colors: ThemeColors;
  pendingSync: PendingThemeSync | null;
  setMode: (mode: ThemeMode) => Promise<void>;
  setPackId: (id: SharedThemePackId) => Promise<void>;
  toggleTheme: () => Promise<void>;
  applyRemotePreferences: (prefs: { mode?: ThemeMode; packId?: SharedThemePackId }) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function buildColors(pack: SharedThemeSummary, mode: ThemeMode): ThemeColors {
  const base = mode === 'dark' ? DARK_COLORS : LIGHT_COLORS;
  const palette = mode === 'dark' ? pack.dark : pack.light;
  return {
    ...base,
    primary: palette.brandPrimary,
    primaryPressed: palette.brandHover,
    primaryText: palette.brandText,
    primarySoftBg: palette.brandSoft,
    primaryBorder: palette.brandBorder,
    background: palette.canvas,
    card: palette.surface,
    subtle: palette.subtle,
    text: palette.ink,
    textSecondary: palette.inkSecondary,
    muted: palette.inkMuted,
    border: palette.hairline,
    inputBg: palette.surface,
    secondaryBg: palette.subtle,
    unreadCardBg: palette.brandSoft,
    headerTitle: palette.ink,
  };
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(DEFAULT_THEME_MODE);
  const [packId, setPackIdState] = useState<SharedThemePackId>(DEFAULT_THEME_PACK_ID);
  const [pendingSync, setPendingSync] = useState<PendingThemeSync | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(MODE_STORAGE_KEY),
      AsyncStorage.getItem(PACK_STORAGE_KEY),
    ])
      .then(([savedMode, savedPack]) => {
        if (!active) return;
        if (savedMode === 'light' || savedMode === 'dark') {
          setModeState(savedMode);
        }
        const resolved = resolveSharedThemePackId(savedPack);
        if (resolved) {
          setPackIdState(resolved);
        }
      })
      .catch(() => {
        /* fallback to defaults */
      });
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback(async (next: ThemeMode) => {
    setModeState(next);
    setPendingSync((prev) => ({ seq: (prev?.seq ?? 0) + 1, patch: { theme: next } }));
    await AsyncStorage.setItem(MODE_STORAGE_KEY, next).catch(() => {});
  }, []);

  const setPackId = useCallback(async (next: SharedThemePackId) => {
    setPackIdState(next);
    setPendingSync((prev) => ({ seq: (prev?.seq ?? 0) + 1, patch: { packSelection: next } }));
    await AsyncStorage.setItem(PACK_STORAGE_KEY, next).catch(() => {});
  }, []);

  const toggleTheme = useCallback(async () => {
    const next: ThemeMode = mode === 'dark' ? 'light' : 'dark';
    await setMode(next);
  }, [mode, setMode]);

  const applyRemotePreferences = useCallback(
    async (prefs: { mode?: ThemeMode; packId?: SharedThemePackId }) => {
      if (prefs.mode === 'light' || prefs.mode === 'dark') {
        setModeState(prefs.mode);
        await AsyncStorage.setItem(MODE_STORAGE_KEY, prefs.mode).catch(() => {});
      }
      if (prefs.packId && resolveSharedThemePackId(prefs.packId)) {
        setPackIdState(prefs.packId);
        await AsyncStorage.setItem(PACK_STORAGE_KEY, prefs.packId).catch(() => {});
      }
    },
    [],
  );

  const activePack = useMemo(
    () =>
      SHARED_THEME_PACKS.find((p) => p.id === packId) ??
      SHARED_THEME_PACKS.find((p) => p.id === DEFAULT_THEME_PACK_ID) ??
      SHARED_THEME_PACKS[SHARED_THEME_PACKS.length - 1],
    [packId],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      packId,
      activePack,
      packs: SHARED_THEME_PACKS,
      colors: buildColors(activePack, mode),
      pendingSync,
      setMode,
      setPackId,
      toggleTheme,
      applyRemotePreferences,
    }),
    [mode, packId, activePack, pendingSync, setMode, setPackId, toggleTheme, applyRemotePreferences],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
