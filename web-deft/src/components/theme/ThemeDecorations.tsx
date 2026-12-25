import React from 'react';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import type { ProgressThumbType } from '@/themes';

/**
 * Decorative top/corner overlays for hero cards & featured frames.
 * Automatically hidden when `decorationsEnabled` is false or outside ThemeProvider.
 */
export const FrameDecorationOverlay: React.FC = () => {
  const theme = useOptionalTheme();
  if (!theme || theme.adminCleanMode || !theme.decorationsEnabled) return null;
  const deco = (theme.previewPack ?? theme.activePack).skin.frameDecoration;

  if (deco === 'none') return null;

  if (deco === 'snow-cap') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 280 26"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -top-1.5 left-0 right-0 z-20 h-6 w-full"
      >
        <path
          d="M0 10 C 20 2, 42 18, 68 8 C 92 -1, 118 16, 146 9 C 176 2, 200 18, 228 8 C 250 1, 266 13, 280 8 L 280 0 L 0 0 Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
        <circle cx="38" cy="14" r="3" fill="#E0F2FE" />
        <circle cx="152" cy="13" r="2.5" fill="#E0F2FE" />
        <circle cx="236" cy="12" r="3" fill="#E0F2FE" />
      </svg>
    );
  }

  if (deco === 'cute-ears') {
    return (
      <>
        {/* Cute pastel cat ears peeking above the card top-left */}
        <svg
          aria-hidden="true"
          viewBox="0 0 88 26"
          className="pointer-events-none absolute -top-4 left-5 z-20 h-6 w-20"
        >
          <path d="M12 24 L20 4 L34 22 Z" fill="#FFFFFF" stroke="#E89EC0" strokeWidth="3" strokeLinejoin="round" />
          <path d="M18 20 L21 10 L29 19 Z" fill="#FBCFE8" />
          <path d="M54 22 L68 4 L76 24 Z" fill="#FFFFFF" stroke="#E89EC0" strokeWidth="3" strokeLinejoin="round" />
          <path d="M59 19 L67 10 L70 20 Z" fill="#FBCFE8" />
        </svg>
        {/* Washi tape sticker at top-right */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 right-6 z-20 h-4 w-12 rotate-6 rounded-[3px] border border-pink-300/80 bg-pink-200/75 shadow-xs"
        />
      </>
    );
  }

  if (deco === 'spring-petal') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 90 50"
        className="pointer-events-none absolute -top-1 right-1 z-20 h-11 w-20"
      >
        <path d="M88 6 Q 60 12 34 28" stroke="#B7797B" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <g transform="translate(56 14)">
          <circle cx="0" cy="-5" r="5" fill="#FBCFE8" />
          <circle cx="5" cy="-1" r="5" fill="#F9A8D4" />
          <circle cx="3" cy="5" r="5" fill="#FBCFE8" />
          <circle cx="-3" cy="5" r="5" fill="#F9A8D4" />
          <circle cx="-5" cy="-1" r="5" fill="#FBCFE8" />
          <circle cx="0" cy="0" r="2.5" fill="#FDE68A" />
        </g>
        <g transform="translate(34 26) scale(0.75)">
          <circle cx="0" cy="-5" r="5" fill="#FDE2E8" />
          <circle cx="5" cy="-1" r="5" fill="#FBCFE8" />
          <circle cx="3" cy="5" r="5" fill="#FDE2E8" />
          <circle cx="-3" cy="5" r="5" fill="#FBCFE8" />
          <circle cx="-5" cy="-1" r="5" fill="#FDE2E8" />
          <circle cx="0" cy="0" r="2.5" fill="#FCD34D" />
        </g>
      </svg>
    );
  }

  // autumn-leaf
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 56 44"
      className="pointer-events-none absolute -top-2 right-3 z-20 h-9 w-12"
    >
      <path
        d="M32 6 C 46 8, 50 22, 36 32 C 26 28, 22 18, 32 6 Z"
        fill="#E59A54"
        stroke="#B45309"
        strokeWidth="1.5"
      />
      <path d="M33 10 L35 28" stroke="#92400E" strokeWidth="1.2" strokeLinecap="round" />
      <path
        d="M18 14 C 24 22, 22 32, 10 36 C 4 28, 8 18, 18 14 Z"
        fill="#D97736"
        stroke="#92400E"
        strokeWidth="1.5"
      />
    </svg>
  );
};

/**
 * Small seasonal/cute accessory perched on top of the DEFT BrandMark logo.
 */
export const LogoAccessoryBadge: React.FC = () => {
  const theme = useOptionalTheme();
  if (!theme || !theme.decorationsEnabled) return null;
  const acc = theme.activePack.skin.logoAccessory;
  if (acc === 'none') return null;

  if (acc === 'cat-ears') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 28 10"
        className="pointer-events-none absolute -top-1.5 left-0 h-2.5 w-full"
      >
        <path d="M3 9 L7 1 L11 9 Z" fill="#F472B6" stroke="#9D174D" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M17 9 L21 1 L25 9 Z" fill="#F472B6" stroke="#9D174D" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }

  if (acc === 'snowflake') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="pointer-events-none absolute -right-1.5 -top-1.5 h-3.5 w-3.5"
      >
        <circle cx="8" cy="8" r="7" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.5" />
        <path d="M8 3.5V12.5M3.5 8H12.5M5 5L11 11M11 5L5 11" stroke="#2563EB" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (acc === 'blossom') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="pointer-events-none absolute -right-1.5 -top-1.5 h-3.5 w-3.5"
      >
        <circle cx="8" cy="4.5" r="3" fill="#F9A8D4" />
        <circle cx="11.5" cy="7.5" r="3" fill="#FBCFE8" />
        <circle cx="10" cy="11.5" r="3" fill="#F9A8D4" />
        <circle cx="6" cy="11.5" r="3" fill="#FBCFE8" />
        <circle cx="4.5" cy="7.5" r="3" fill="#F9A8D4" />
        <circle cx="8" cy="8" r="2" fill="#FDE047" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="pointer-events-none absolute -right-1.5 -top-1.5 h-3.5 w-3.5"
    >
      <path d="M13 3C7 3 3 7 3 13C9 13 13 9 13 3Z" fill="#34D399" stroke="#047857" strokeWidth="1.2" />
    </svg>
  );
};

/**
 * Tiny mascot thumb sliding along the leading edge of a progress bar.
 */
export const ProgressMascotThumb: React.FC<{
  type: ProgressThumbType;
  leftPercent: number;
}> = ({ type, leftPercent }) => {
  if (type === 'none') return null;
  const clamped = Math.max(4, Math.min(96, leftPercent));

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-300"
      style={{ left: `${clamped}%` }}
    >
      {type === 'snowflake' && (
        <svg viewBox="0 0 20 20" className="h-5 w-5 drop-shadow-xs">
          <circle cx="10" cy="10" r="9" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.8" />
          <path d="M10 4V16M4 10H16M6 6L14 14M14 6L6 14" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}
      {type === 'cat' && (
        <svg viewBox="0 0 22 22" className="h-5 w-5 drop-shadow-xs">
          <path d="M4 10L6 3L10 7H12L16 3L18 10V13C18 16.5 15 19 11 19C7 19 4 16.5 4 13V10Z" fill="#FFFFFF" stroke="#DB2777" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="8.5" cy="12" r="1.2" fill="#3A2234" />
          <circle cx="13.5" cy="12" r="1.2" fill="#3A2234" />
          <circle cx="6.5" cy="14" r="1.4" fill="#F9A8D4" />
          <circle cx="15.5" cy="14" r="1.4" fill="#F9A8D4" />
          <path d="M10 13.5L11 14.5L12 13.5" stroke="#DB2777" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        </svg>
      )}
      {type === 'blossom' && (
        <svg viewBox="0 0 20 20" className="h-5 w-5 drop-shadow-xs">
          <circle cx="10" cy="5.5" r="3.8" fill="#FBCFE8" stroke="#DB2777" strokeWidth="1.2" />
          <circle cx="14.5" cy="9" r="3.8" fill="#F9A8D4" stroke="#DB2777" strokeWidth="1.2" />
          <circle cx="12.5" cy="14.2" r="3.8" fill="#FBCFE8" stroke="#DB2777" strokeWidth="1.2" />
          <circle cx="7.5" cy="14.2" r="3.8" fill="#F9A8D4" stroke="#DB2777" strokeWidth="1.2" />
          <circle cx="5.5" cy="9" r="3.8" fill="#FBCFE8" stroke="#DB2777" strokeWidth="1.2" />
          <circle cx="10" cy="10" r="2.4" fill="#FDE047" />
        </svg>
      )}
      {type === 'leaf' && (
        <svg viewBox="0 0 20 20" className="h-5 w-5 drop-shadow-xs">
          <circle cx="10" cy="10" r="9" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.5" />
          <path d="M14.5 5.5C9.5 5.5 5.5 9.5 5.5 14.5C10.5 14.5 14.5 10.5 14.5 5.5Z" fill="#E59A54" stroke="#92400E" strokeWidth="1.3" />
        </svg>
      )}
    </span>
  );
};
