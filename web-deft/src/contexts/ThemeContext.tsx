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
  getStoredThemePackSelection,
  setStoredAmbientFxEnabled,
  setStoredBackdropIntensity,
  setStoredCustomThemePacksRaw,
  setStoredDecorationsEnabled,
  setStoredTheme,
  setStoredThemePackSelection,
} from '@/utils/storage';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  packSelection: string;
  setPackSelection: (selection: string) => void;
  activePack: ThemePack;
  activeSeasonalPack: ThemePack | null;
  builtinPacks: readonly ThemePack[];
  customPacks: ThemePack[];
  allPacks: ThemePack[];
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
  const [theme, setThemeState] = useState<ThemeMode>(() => getStoredTheme() ?? DEFAULT_THEME_MODE);
  const [packSelection, setPackSelectionState] = useState<string>(
    () => getStoredThemePackSelection() ?? DEFAULT_THEME_PACK_ID,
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
  const [celebrationSeq, setCelebrationSeq] = useState<number>(0);
  const celebTimerRef = useRef<number | null>(null);

  const activeSeasonalPack = useMemo(
    () => resolveActiveSeasonalOrEventPack(BUILTIN_THEME_PACKS),
    [],
  );

  const allPacks = useMemo(
    () => [...BUILTIN_THEME_PACKS, ...customPacks],
    [customPacks],
  );

  const activePack = useMemo<ThemePack>(() => {
    if (packSelection === 'auto') {
      return activeSeasonalPack ?? getDefaultThemePack();
    }
    return allPacks.find((p) => p.id === packSelection) ?? getDefaultThemePack();
  }, [packSelection, activeSeasonalPack, allPacks]);

  useEffect(() => {
    applyThemeToDocument(activePack, theme, { decorationsEnabled, ambientFxEnabled });
    setStoredTheme(theme);
  }, [activePack, theme, decorationsEnabled, ambientFxEnabled]);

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

  const setTheme = useCallback((mode: ThemeMode) => setThemeState(mode), []);
  const toggleTheme = useCallback(() => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark')), []);
  const setPackSelection = useCallback((selection: string) => setPackSelectionState(selection), []);
  const setBackdropIntensity = useCallback((intensity: BackdropIntensity) => setBackdropIntensityState(intensity), []);
  const setAmbientFxEnabled = useCallback((enabled: boolean) => setAmbientFxEnabledState(enabled), []);
  const setDecorationsEnabled = useCallback((enabled: boolean) => setDecorationsEnabledState(enabled), []);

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
        setTheme,
        toggleTheme,
        packSelection,
        setPackSelection,
        activePack,
        activeSeasonalPack,
        builtinPacks: BUILTIN_THEME_PACKS,
        customPacks,
        allPacks,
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
