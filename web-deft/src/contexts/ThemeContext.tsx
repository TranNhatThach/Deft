import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEFAULT_THEME_MODE, DEFAULT_THEME_PACK_ID } from '@shared/themes';
import { themesApi } from '@/api/services';
import {
  BUILTIN_THEME_PACKS,
  applyThemeToDocument,
  getDefaultThemePack,
  resolveActiveSeasonalOrEventPack,
  validateThemePackPayload,
  type BackdropIntensity,
  type ThemeMode,
  type ThemePack,
} from '@/themes';
import {
  getStoredAmbientFxEnabled,
  getStoredBackdropIntensity,
  getStoredCustomThemePacksRaw,
  getStoredDecorationsEnabled,
  getStoredTheme,
  getStoredThemeOverrides,
  getStoredThemePackSelection,
  setStoredAmbientFxEnabled,
  setStoredBackdropIntensity,
  setStoredCustomThemePacksRaw,
  setStoredDecorationsEnabled,
  setStoredTheme,
  setStoredThemeOverrides,
  setStoredThemePackSelection,
  type StoredThemeOverrides,
  type StoredThemePreference,
} from '@/utils/storage';

export type ThemePreference = StoredThemePreference;

function readSystemDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

interface ThemeContextValue {
  theme: ThemeMode;
  themePreference: ThemePreference;
  setTheme: (mode: ThemeMode) => void;
  setThemePreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;
  packSelection: string;
  setPackSelection: (selection: string) => void;
  activePack: ThemePack;
  /** Active pack merged with any user layer overrides (iconPack, fontPreset, wallpaperKey) */
  effectivePack: ThemePack;
  activeSeasonalPack: ThemePack | null;
  builtinPacks: readonly ThemePack[];
  customPacks: ThemePack[];
  allPacks: ThemePack[];
  /** Independent Layer Overrides (Part 7) */
  themeOverrides: StoredThemeOverrides;
  hasThemeOverrides: boolean;
  setThemeOverride: <K extends keyof StoredThemeOverrides>(
    key: K,
    value: StoredThemeOverrides[K] | undefined,
  ) => void;
  resetThemeOverrides: () => void;
  /** Independent User Control 1: Wallpaper/Backdrop intensity */
  backdropIntensity: BackdropIntensity;
  setBackdropIntensity: (intensity: BackdropIntensity) => void;
  /** Independent User Control 2: Ambient particles & celebration motion */
  ambientFxEnabled: boolean;
  setAmbientFxEnabled: (enabled: boolean) => void;
  /** Independent User Control 3: Card frame decorations, mascots & logo accessories */
  decorationsEnabled: boolean;
  setDecorationsEnabled: (enabled: boolean) => void;
  /** Celebration burst trigger token (0 = idle) */
  celebrationSeq: number;
  triggerCelebration: () => void;
  /** AI & Custom Pack Management */
  saveCustomPack: (pack: ThemePack, activate?: boolean) => void;
  deleteCustomPack: (packId: string) => void;
  importThemePackJson: (jsonText: string) => { ok: true; pack: ThemePack } | { ok: false; error: string };
  /** Sandbox Preview (never persists or syncs until Apply is clicked) */
  isPreviewing: boolean;
  previewPackId: string | null;
  previewMode: ThemeMode | null;
  previewPack: ThemePack | null;
  startPreview: (packId: string) => void;
  setPreviewMode: (mode: ThemeMode) => void;
  applyPreview: () => void;
  cancelPreview: () => void;
  /** High-contrast clean surface override used on /admin (Part 8) */
  adminCleanMode: boolean;
  setAdminCleanMode: (enabled: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function loadValidatedCustomPacks(): ThemePack[] {
  const fallback = getDefaultThemePack();
  const rawList = getStoredCustomThemePacksRaw();
  const valid: ThemePack[] = [];
  for (const item of rawList) {
    const res = validateThemePackPayload(item, fallback);
    if (res.ok) valid.push(res.pack);
  }
  return valid;
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(
    () => getStoredTheme() ?? DEFAULT_THEME_MODE,
  );
  const [systemDark, setSystemDark] = useState<boolean>(() => readSystemDark());
  const theme: ThemeMode = themePreference === 'system' ? (systemDark ? 'dark' : 'light') : themePreference;

  const [packSelection, setPackSelectionState] = useState<string>(
    () => getStoredThemePackSelection() ?? DEFAULT_THEME_PACK_ID,
  );
  const [themeOverrides, setThemeOverrides] = useState<StoredThemeOverrides>(() =>
    getStoredThemeOverrides(),
  );
  const [backdropIntensity, setBackdropIntensityState] = useState<BackdropIntensity>(
    () => getStoredBackdropIntensity() ?? 'subtle',
  );
  const [ambientFxEnabled, setAmbientFxEnabledState] = useState<boolean>(
    () => getStoredAmbientFxEnabled(),
  );
  const [decorationsEnabled, setDecorationsEnabledState] = useState<boolean>(
    () => getStoredDecorationsEnabled(),
  );
  const [customPacks, setCustomPacks] = useState<ThemePack[]>(() => loadValidatedCustomPacks());
  const [publishedPacks, setPublishedPacks] = useState<ThemePack[]>([]);
  const [previewPackId, setPreviewPackId] = useState<string | null>(null);
  const [previewMode, setPreviewModeState] = useState<ThemeMode | null>(null);
  const [adminCleanMode, setAdminCleanModeState] = useState<boolean>(false);
  const [celebrationSeq, setCelebrationSeq] = useState<number>(0);
  const celebTimerRef = useRef<number | null>(null);

  const activeSeasonalPack = useMemo(
    () => resolveActiveSeasonalOrEventPack(BUILTIN_THEME_PACKS),
    [],
  );

  const refreshPublishedThemes = useCallback(async () => {
    try {
      const res = await themesApi.listPublic();
      const fallback = getDefaultThemePack();
      const validated: ThemePack[] = [];
      for (const record of res?.data ?? []) {
        const result = validateThemePackPayload(record.manifest, fallback);
        if (result.ok) {
          validated.push({
            ...result.pack,
            id: record.id,
            name: record.name,
            source: 'builtin',
          });
        }
      }
      setPublishedPacks(validated);
    } catch {
      // Offline or endpoint unavailable — gracefully retain built-in + custom themes.
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof fetch === 'function') {
      void refreshPublishedThemes();
    }
  }, [refreshPublishedThemes]);

  const allPacks = useMemo(() => {
    const seen = new Set<string>(BUILTIN_THEME_PACKS.map((p) => p.id));
    const uniqueServer = publishedPacks.filter((p) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
    const uniqueCustom = customPacks.filter((p) => !seen.has(p.id));
    return [...BUILTIN_THEME_PACKS, ...uniqueServer, ...uniqueCustom];
  }, [publishedPacks, customPacks]);

  const activePack = useMemo<ThemePack>(() => {
    if (packSelection === 'auto') {
      return activeSeasonalPack ?? getDefaultThemePack();
    }
    return allPacks.find((p) => p.id === packSelection) ?? getDefaultThemePack();
  }, [packSelection, activeSeasonalPack, allPacks]);

  const previewPack = useMemo<ThemePack | null>(() => {
    if (!previewPackId) return null;
    return allPacks.find((p) => p.id === previewPackId) ?? null;
  }, [previewPackId, allPacks]);

  const isPreviewing = previewPack !== null;
  const hasThemeOverrides = Object.keys(themeOverrides).length > 0;

  // Apply user layer overrides on activePack; keep preview authentic (un-overridden).
  const overriddenActivePack = useMemo<ThemePack>(() => {
    if (!hasThemeOverrides) return activePack;
    const nextBackdrop =
      themeOverrides.wallpaperKey === 'none'
        ? { ...activePack.backdrop, type: 'none' as const, wallpaperKey: undefined, mobileWallpaperKey: undefined }
        : themeOverrides.wallpaperKey
          ? {
              ...activePack.backdrop,
              type: 'wallpaper' as const,
              wallpaperKey: themeOverrides.wallpaperKey,
              mobileWallpaperKey:
                themeOverrides.wallpaperKey === 'winter-frost'
                  ? ('winter-frost-mobile' as const)
                  : themeOverrides.wallpaperKey === 'cute-pastel'
                    ? ('cute-pastel-mobile' as const)
                    : undefined,
            }
          : activePack.backdrop;

    return {
      ...activePack,
      backdrop: nextBackdrop,
      skin: {
        ...activePack.skin,
        ...(themeOverrides.iconPack ? { iconPack: themeOverrides.iconPack } : {}),
        ...(themeOverrides.fontPreset ? { fontPreset: themeOverrides.fontPreset } : {}),
      },
    };
  }, [activePack, themeOverrides, hasThemeOverrides]);

  const effectivePack = previewPack ?? overriddenActivePack;
  const effectiveMode = previewMode ?? theme;

  // Watch OS color scheme ONLY when preference is 'system'.
  useEffect(() => {
    if (themePreference !== 'system' || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemDark(mq.matches);
    const handler = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, [themePreference]);

  // Apply effective theme to document; Admin Clean Mode locks crisp solid surfaces without changing user prefs.
  useEffect(() => {
    const packToApply: ThemePack = adminCleanMode
      ? {
          ...effectivePack,
          backdrop: {
            ...effectivePack.backdrop,
            type: 'none',
            surfaceAlphaLight: 1,
            surfaceAlphaDark: 1,
          },
          skin: {
            ...effectivePack.skin,
            surfaceStyle: 'clean',
            radiusPreset: 'modern',
            fontPreset: 'inter',
            navStyle: 'docked',
            iconPack: 'lucide',
            frameDecoration: 'none',
            logoAccessory: 'none',
            ambientFx: 'none',
            celebrationFx: 'none',
          },
        }
      : effectivePack;

    applyThemeToDocument(packToApply, effectiveMode, {
      decorationsEnabled: adminCleanMode ? false : decorationsEnabled,
      ambientFxEnabled: adminCleanMode ? false : ambientFxEnabled,
    });
    document.documentElement.dataset.adminClean = adminCleanMode ? 'on' : 'off';
  }, [effectivePack, effectiveMode, decorationsEnabled, ambientFxEnabled, adminCleanMode]);

  // Persist ONLY real committed theme preference (never sandbox preview mode).
  useEffect(() => {
    setStoredTheme(themePreference);
  }, [themePreference]);

  useEffect(() => {
    setStoredThemeOverrides(themeOverrides);
  }, [themeOverrides]);

  useEffect(() => {
    setStoredThemePackSelection(packSelection);
  }, [packSelection]);

  useEffect(() => {
    setStoredBackdropIntensity(backdropIntensity);
  }, [backdropIntensity]);

  useEffect(() => {
    setStoredAmbientFxEnabled(ambientFxEnabled);
  }, [ambientFxEnabled]);

  useEffect(() => {
    setStoredDecorationsEnabled(decorationsEnabled);
  }, [decorationsEnabled]);

  useEffect(() => {
    return () => {
      if (celebTimerRef.current !== null) window.clearTimeout(celebTimerRef.current);
    };
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => setThemePreferenceState(mode), []);
  const setThemePreference = useCallback((pref: ThemePreference) => setThemePreferenceState(pref), []);
  const toggleTheme = useCallback(
    () => setThemePreferenceState((prev) => {
      const current = prev === 'system' ? (readSystemDark() ? 'dark' : 'light') : prev;
      return current === 'dark' ? 'light' : 'dark';
    }),
    [],
  );
  const setThemeOverride = useCallback(
    <K extends keyof StoredThemeOverrides>(key: K, value: StoredThemeOverrides[K] | undefined) => {
      setThemeOverrides((prev) => {
        const next = { ...prev };
        if (value === undefined) {
          delete next[key];
        } else {
          next[key] = value;
        }
        return next;
      });
    },
    [],
  );
  const resetThemeOverrides = useCallback(() => setThemeOverrides({}), []);
  const setPackSelection = useCallback((selection: string) => setPackSelectionState(selection), []);
  const setBackdropIntensity = useCallback((intensity: BackdropIntensity) => setBackdropIntensityState(intensity), []);
  const setAmbientFxEnabled = useCallback((enabled: boolean) => setAmbientFxEnabledState(enabled), []);
  const setDecorationsEnabled = useCallback((enabled: boolean) => setDecorationsEnabledState(enabled), []);
  const setAdminCleanMode = useCallback((enabled: boolean) => setAdminCleanModeState(enabled), []);

  const startPreview = useCallback((packId: string) => {
    setPreviewPackId(packId);
    setPreviewModeState(null);
  }, []);

  const setPreviewMode = useCallback((mode: ThemeMode) => {
    setPreviewModeState(mode);
  }, []);

  const applyPreview = useCallback(() => {
    if (previewPackId) {
      setPackSelectionState(previewPackId);
    }
    if (previewMode) {
      setThemePreferenceState(previewMode);
    }
    setPreviewPackId(null);
    setPreviewModeState(null);
  }, [previewPackId, previewMode]);

  const cancelPreview = useCallback(() => {
    setPreviewPackId(null);
    setPreviewModeState(null);
  }, []);

  const triggerCelebration = useCallback(() => {
    if (!ambientFxEnabled || activePack.skin.celebrationFx === 'none') return;
    setCelebrationSeq((prev) => prev + 1);
    if (celebTimerRef.current !== null) window.clearTimeout(celebTimerRef.current);
    celebTimerRef.current = window.setTimeout(() => {
      setCelebrationSeq(0);
      celebTimerRef.current = null;
    }, 1600);
  }, [ambientFxEnabled, activePack.skin.celebrationFx]);

  const saveCustomPack = useCallback((pack: ThemePack, activate: boolean = true) => {
    setCustomPacks((prev) => {
      const next = [pack, ...prev.filter((item) => item.id !== pack.id)].slice(0, 12);
      setStoredCustomThemePacksRaw(next);
      return next;
    });
    if (activate) {
      setPackSelectionState(pack.id);
    }
  }, []);

  const deleteCustomPack = useCallback((packId: string) => {
    setCustomPacks((prev) => {
      const next = prev.filter((item) => item.id !== packId);
      setStoredCustomThemePacksRaw(next);
      return next;
    });
    setPackSelectionState((current) => (current === packId ? 'auto' : current));
  }, []);

  const importThemePackJson = useCallback(
    (jsonText: string): { ok: true; pack: ThemePack } | { ok: false; error: string } => {
      try {
        const parsed: unknown = JSON.parse(jsonText);
        const validated = validateThemePackPayload(parsed, getDefaultThemePack());
        if (!validated.ok) return validated;
        saveCustomPack(validated.pack, true);
        return validated;
      } catch {
        return { ok: false, error: 'JSON không hợp lệ. Vui lòng kiểm tra lại cú pháp dấu ngoặc và dấu phẩy.' };
      }
    },
    [saveCustomPack],
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        themePreference,
        setTheme,
        setThemePreference,
        toggleTheme,
        packSelection,
        setPackSelection,
        activePack,
        effectivePack,
        activeSeasonalPack,
        builtinPacks: BUILTIN_THEME_PACKS,
        customPacks,
        allPacks,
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
        celebrationSeq,
        triggerCelebration,
        saveCustomPack,
        deleteCustomPack,
        importThemePackJson,
        isPreviewing,
        previewPackId,
        previewMode,
        previewPack,
        startPreview,
        setPreviewMode,
        applyPreview,
        cancelPreview,
        adminCleanMode,
        setAdminCleanMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

export function useOptionalTheme(): ThemeContextValue | null {
  return useContext(ThemeContext) ?? null;
}
