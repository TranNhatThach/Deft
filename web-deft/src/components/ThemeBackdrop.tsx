import React from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { MOBILE_WALLPAPER_ASSETS, WALLPAPER_ASSETS } from '@/themes';
import { AmbientParticles } from './theme/AmbientParticles';
import { CelebrationOverlay } from './theme/CelebrationOverlay';

/**
 * Isolated ambient wallpaper/pattern + particles + celebration layer rendered behind the app.
 * - Supports separate Mobile (9:16) and Desktop (16:9) wallpapers for optimal framing.
 * - Respects Light/Dark mode, intensity preference ('off' | 'subtle' | 'vivid'),
 *   and independent ambient motion toggle.
 */
export const ThemeBackdrop: React.FC = () => {
  const { effectivePack, previewMode, theme, backdropIntensity, adminCleanMode } = useTheme();
  if (adminCleanMode) return null;
  const effectiveMode = previewMode ?? theme;
  const { backdrop } = effectivePack;

  const renderBackdropLayer = () => {
    if (backdropIntensity === 'off' || backdrop.type === 'none') {
      return null;
    }

    const boost = backdropIntensity === 'vivid' ? 1.25 : 1;

    if (backdrop.type === 'wallpaper' && backdrop.wallpaperKey) {
      const desktopUrl = WALLPAPER_ASSETS[backdrop.wallpaperKey];
      if (!desktopUrl) return null;

      const mobileUrl = backdrop.mobileWallpaperKey
        ? MOBILE_WALLPAPER_ASSETS[backdrop.mobileWallpaperKey]
        : desktopUrl;

      const baseOpacity =
        effectiveMode === 'dark' ? (backdrop.darkOpacity ?? 0.28) : (backdrop.lightOpacity ?? 0.85);
      const effectiveOpacity = Math.min(effectiveMode === 'dark' ? 0.42 : 0.98, baseOpacity * boost);

      return (
        <div
          aria-hidden="true"
          data-testid="theme-backdrop"
          data-backdrop-key={backdrop.wallpaperKey}
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          {/* Mobile 9:16 optimized wallpaper */}
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-300 md:hidden"
            style={{
              backgroundImage: `url(${mobileUrl})`,
              opacity: effectiveOpacity,
            }}
          />
          {/* Desktop 16:9 optimized wallpaper */}
          <div
            className="absolute inset-0 hidden bg-cover bg-bottom bg-no-repeat transition-opacity duration-300 md:block"
            style={{
              backgroundImage: `url(${desktopUrl})`,
              opacity: effectiveOpacity,
            }}
          />
          {/* Light readability wash keeping text crisp while letting art shine through */}
          <div
            className="absolute inset-0"
            style={{
              background:
                effectiveMode === 'dark'
                  ? 'linear-gradient(180deg, rgba(8, 14, 28, 0.55) 0%, rgba(8, 14, 28, 0.25) 60%, rgba(8, 14, 28, 0.4) 100%)'
                  : backdropIntensity === 'vivid'
                    ? 'transparent'
                    : 'linear-gradient(180deg, color-mix(in srgb, var(--bg-canvas) 26%, transparent) 0%, transparent 55%)',
            }}
          />
        </div>
      );
    }

    if (backdrop.type === 'pattern' && backdrop.patternKey) {
      const baseOpacity =
        effectiveMode === 'dark' ? (backdrop.darkOpacity ?? 0.3) : (backdrop.lightOpacity ?? 0.6);
      const effectiveOpacity = Math.min(0.85, baseOpacity * boost);

      let backgroundImage = 'radial-gradient(var(--border-hairline) 1.5px, transparent 1.5px)';
      let backgroundSize = '22px 22px';

      if (backdrop.patternKey === 'grid') {
        backgroundImage =
          'linear-gradient(to right, var(--border-hairline) 1px, transparent 1px), linear-gradient(to bottom, var(--border-hairline) 1px, transparent 1px)';
        backgroundSize = '28px 28px';
      } else if (backdrop.patternKey === 'snowflakes') {
        backgroundImage =
          'radial-gradient(var(--brand-border) 2px, transparent 2px), radial-gradient(var(--border-hairline) 1.2px, transparent 1.2px)';
        backgroundSize = '34px 34px, 19px 19px';
      }

      return (
        <div
          aria-hidden="true"
          data-testid="theme-backdrop"
          data-backdrop-key={backdrop.patternKey}
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            backgroundImage,
            backgroundSize,
            opacity: effectiveOpacity,
          }}
        />
      );
    }

    return null;
  };

  return (
    <>
      {renderBackdropLayer()}
      <AmbientParticles />
      <CelebrationOverlay />
    </>
  );
};
