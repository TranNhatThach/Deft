import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  BUILTIN_THEME_PACKS,
  buildThemePackFromSeed,
  ensureAccessiblePrimaryHex,
  getContrastRatio,
  getDefaultThemePack,
  resolveActiveSeasonalOrEventPack,
  validateThemePackPayload,
} from '@/themes';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { ThemeBackdrop } from '@/components/ThemeBackdrop';
import { ThemeGallerySection } from '@/components/ThemeGallerySection';
import { GoalStageArt } from '@/components/theme/ThemeMascots';

describe('ThemeSkin V2 Engine (Phases 1–3) & Safety', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme-pack');
    document.documentElement.removeAttribute('data-surface-style');
    document.documentElement.removeAttribute('data-font-preset');
  });

  it('resolves seasonal and event windows accurately including year wrap-around and event priority', () => {
    expect(resolveActiveSeasonalOrEventPack(BUILTIN_THEME_PACKS, new Date(2026, 11, 21))?.id).toBe('winter-frost');
    expect(resolveActiveSeasonalOrEventPack(BUILTIN_THEME_PACKS, new Date(2026, 1, 1))?.id).toBe('spring-blossom');
    expect(resolveActiveSeasonalOrEventPack(BUILTIN_THEME_PACKS, new Date(2026, 9, 10))?.id).toBe('autumn-study');
    expect(resolveActiveSeasonalOrEventPack(BUILTIN_THEME_PACKS, new Date(2026, 5, 15))).toBeNull();
  });

  it('enforces WCAG AA >= 4.5:1 contrast for pastel AI primary colors and builds V2 skin config', () => {
    const adjusted = ensureAccessiblePrimaryHex('#f9a8d4');
    expect(getContrastRatio(adjusted, '#ffffff')).toBeGreaterThanOrEqual(4.5);

    const cutePack = buildThemePackFromSeed({
      id: 'bunny-pink',
      name: 'Bunny Pink',
      primaryHex: '#fde68a',
      wallpaperKey: 'cute-pastel',
      surfaceStyle: 'sticker',
      fontPreset: 'nunito',
      ambientFx: 'sparkles',
      heroMascot: 'cat',
      source: 'ai',
    });
    expect(cutePack.schemaVersion).toBe(2);
    expect(cutePack.skin.surfaceStyle).toBe('sticker');
    expect(cutePack.skin.radiusPreset).toBe('bubbly');
    expect(cutePack.skin.fontPreset).toBe('nunito');
    expect(cutePack.skin.iconPack).toBe('cute-svg');
    expect(getContrastRatio(cutePack.light.brandPrimary, '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('rejects malformed AI JSON and strips untrusted wallpaper URLs or invalid skin values', () => {
    const fallback = getDefaultThemePack();

    expect(
      validateThemePackPayload({ name: 'Bad', primaryHex: 'javascript:alert(1)' }, fallback).ok,
    ).toBe(false);

    const untrusted = validateThemePackPayload(
      {
        name: 'External Attack',
        primaryHex: '#db2777',
        wallpaperKey: 'https://evil.example/bg.png',
        surfaceStyle: 'hacker-css',
      },
      fallback,
    );
    expect(untrusted.ok).toBe(true);
    if (untrusted.ok) {
      expect(untrusted.pack.backdrop.type).toBe('none');
      expect(untrusted.pack.skin.surfaceStyle).toBe('clean');
    }
  });

  it('applies Cute Pastel Sticker full-skin attributes, toggles ambient FX & decorations, and renders GoalStageArt', () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <ThemeBackdrop />
          <ThemeGallerySection />
          <GoalStageArt style="jar" percent={100} />
        </ToastProvider>
      </ThemeProvider>,
    );

    // Switch to Cute Pastel Sticker showcase
    fireEvent.click(screen.getByRole('button', { name: /Áp dụng Cute Pastel · Sticker/i }));
    expect(document.documentElement.dataset.themePack).toBe('cute-pastel');
    expect(document.documentElement.dataset.surfaceStyle).toBe('sticker');
    expect(document.documentElement.dataset.fontPreset).toBe('nunito');
    expect(document.documentElement.dataset.iconPack).toBe('cute-svg');
    expect(screen.getByTestId('ambient-particles')).toHaveAttribute('data-fx-type', 'sparkles');
    expect(screen.getByTestId('theme-backdrop')).toHaveAttribute('data-backdrop-key', 'cute-pastel');

    // Toggle ambient motion off -> particles unmount
    const switches = screen.getAllByRole('switch');
    fireEvent.click(switches[0]);
    expect(screen.queryByTestId('ambient-particles')).not.toBeInTheDocument();

    // Toggle decorations off -> data-decorations="off"
    fireEvent.click(switches[1]);
    expect(document.documentElement.dataset.decorations).toBe('off');

    // Open AI Studio JSON import
    fireEvent.click(screen.getByRole('button', { name: /Mở Studio AI/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Nhập JSON từ AI/i }));
    fireEvent.change(screen.getByLabelText('Nội dung JSON gói giao diện'), {
      target: {
        value: JSON.stringify({
          name: 'Mèo Dâu AI',
          primaryHex: '#d6336c',
          wallpaperKey: 'cute-pastel',
          surfaceStyle: 'sticker',
          fontPreset: 'nunito',
          ambientFx: 'sparkles',
          heroMascot: 'cat',
        }),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Kiểm duyệt & Áp dụng JSON/i }));
    expect(screen.getByText('Mèo Dâu AI')).toBeInTheDocument();
  });
});
