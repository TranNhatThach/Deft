import React from 'react';
import type { GoalArtStyle, MascotKey } from '@/themes';

interface MascotSvgProps {
  mascot: MascotKey;
  size?: number;
  className?: string;
}

/**
 * Phase 3: Crisp vector mascot art for Hero Balance Card & Empty States.
 */
export const MascotIllustration: React.FC<MascotSvgProps> = ({
  mascot,
  size = 76,
  className = '',
}) => {
  if (mascot === 'none') return null;

  if (mascot === 'cat') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        fill="none"
        aria-hidden="true"
        className={`deft-float-gentle ${className}`}
      >
        <ellipse cx="48" cy="84" rx="28" ry="6" fill="#FBCFE8" opacity="0.6" />
        <path
          d="M24 44 L29 18 L43 32 H53 L67 18 L72 44 C76 62 66 78 48 78 C30 78 20 62 24 44Z"
          fill="#FFFFFF"
          stroke="#DB2777"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path d="M30 34 L32 24 L39 32 Z" fill="#FBCFE8" />
        <path d="M66 34 L64 24 L57 32 Z" fill="#FBCFE8" />
        <circle cx="38" cy="49" r="3.4" fill="#3A2234" />
        <circle cx="58" cy="49" r="3.4" fill="#3A2234" />
        <circle cx="39" cy="47.8" r="1.1" fill="#FFFFFF" />
        <circle cx="59" cy="47.8" r="1.1" fill="#FFFFFF" />
        <ellipse cx="30" cy="56" rx="5.2" ry="3.2" fill="#F9A8D4" opacity="0.85" />
        <ellipse cx="66" cy="56" rx="5.2" ry="3.2" fill="#F9A8D4" opacity="0.85" />
        <path d="M44 54 L48 58 L52 54" stroke="#DB2777" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        {/* Cute coin held in paws */}
        <circle cx="48" cy="70" r="10.5" fill="#FDE047" stroke="#B45309" strokeWidth="2.6" />
        <text x="48" y="74.5" textAnchor="middle" fill="#92400E" fontSize="11" fontWeight="800">₫</text>
      </svg>
    );
  }

  if (mascot === 'snowman') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        fill="none"
        aria-hidden="true"
        className={`deft-float-gentle ${className}`}
      >
        <ellipse cx="48" cy="84" rx="28" ry="6" fill="#BFDBFE" opacity="0.7" />
        <circle cx="48" cy="64" r="20" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="3" />
        <circle cx="48" cy="36" r="15" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="3" />
        {/* Cozy blue scarf */}
        <rect x="33" y="45" width="30" height="8" rx="4" fill="#2563EB" />
        <rect x="54" y="50" width="7" height="14" rx="3.5" fill="#3B82F6" />
        {/* Beanie */}
        <path d="M34 30 C34 19, 62 19, 62 30 Z" fill="#60A5FA" stroke="#1D4ED8" strokeWidth="2.2" />
        <circle cx="48" cy="18" r="4.5" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="2" />
        {/* Face */}
        <circle cx="42.5" cy="35" r="2.2" fill="#0F172A" />
        <circle cx="53.5" cy="35" r="2.2" fill="#0F172A" />
        <path d="M48 38 L55 40 L48 42 Z" fill="#F97316" />
        <circle cx="38" cy="40" r="2.8" fill="#BAE6FD" />
        <circle cx="58" cy="40" r="2.8" fill="#BAE6FD" />
        {/* Buttons */}
        <circle cx="48" cy="61" r="2.2" fill="#2563EB" />
        <circle cx="48" cy="69" r="2.2" fill="#2563EB" />
      </svg>
    );
  }

  if (mascot === 'blossom') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        fill="none"
        aria-hidden="true"
        className={`deft-float-gentle ${className}`}
      >
        <ellipse cx="48" cy="84" rx="24" ry="5" fill="#FBCFE8" opacity="0.65" />
        <path d="M48 76 C48 64, 52 54, 48 42" stroke="#16A34A" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M48 64 C36 62, 32 54, 34 48 C42 48, 46 54, 48 64Z" fill="#86EFAC" stroke="#15803D" strokeWidth="2" />
        <g transform="translate(48 38)">
          <circle cx="0" cy="-16" r="12" fill="#FBCFE8" stroke="#C83E63" strokeWidth="2.4" />
          <circle cx="15" cy="-5" r="12" fill="#F9A8D4" stroke="#C83E63" strokeWidth="2.4" />
          <circle cx="9" cy="13" r="12" fill="#FBCFE8" stroke="#C83E63" strokeWidth="2.4" />
          <circle cx="-9" cy="13" r="12" fill="#F9A8D4" stroke="#C83E63" strokeWidth="2.4" />
          <circle cx="-15" cy="-5" r="12" fill="#FBCFE8" stroke="#C83E63" strokeWidth="2.4" />
          <circle cx="0" cy="0" r="8" fill="#FDE047" stroke="#CA8A04" strokeWidth="2" />
          <circle cx="-2.8" cy="-1" r="1.3" fill="#713F12" />
          <circle cx="2.8" cy="-1" r="1.3" fill="#713F12" />
          <path d="M-2.5 2.5 C-1 4.2 1 4.2 2.5 2.5" stroke="#713F12" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </g>
      </svg>
    );
  }

  if (mascot === 'fox') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        fill="none"
        aria-hidden="true"
        className={`deft-float-gentle ${className}`}
      >
        <ellipse cx="48" cy="84" rx="26" ry="5.5" fill="#FED7AA" opacity="0.7" />
        <path
          d="M22 44 L26 18 L42 32 H54 L70 18 L74 44 C74 64 62 76 48 76 C34 76 22 64 22 44Z"
          fill="#EA8C42"
          stroke="#9A3412"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M24 52 C32 52 40 60 48 76 C56 60 64 52 72 52 C72 66 60 76 48 76 C36 76 24 66 24 52Z" fill="#FFFBEB" />
        <circle cx="38" cy="48" r="3" fill="#291A14" />
        <circle cx="58" cy="48" r="3" fill="#291A14" />
        <circle cx="48" cy="56" r="3.5" fill="#291A14" />
      </svg>
    );
  }

  // sprout
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className={`deft-float-gentle ${className}`}
    >
      <ellipse cx="48" cy="84" rx="22" ry="5" fill="#A7F3D0" opacity="0.75" />
      <path d="M32 56H64L59 80H37L32 56Z" fill="#FDE68A" stroke="#B45309" strokeWidth="2.8" strokeLinejoin="round" />
      <rect x="29" y="50" width="38" height="9" rx="4.5" fill="#FCD34D" stroke="#B45309" strokeWidth="2.5" />
      <path d="M48 50V30" stroke="#047857" strokeWidth="4" strokeLinecap="round" />
      <path d="M48 36 C32 36, 26 24, 34 18 C44 18, 48 26, 48 36Z" fill="#34D399" stroke="#047857" strokeWidth="2.4" />
      <path d="M48 32 C64 32, 70 20, 62 14 C52 14, 48 22, 48 32Z" fill="#6EE7B7" stroke="#047857" strokeWidth="2.4" />
      <circle cx="43" cy="67" r="2" fill="#92400E" />
      <circle cx="53" cy="67" r="2" fill="#92400E" />
    </svg>
  );
};

/**
 * Phase 3: Milestone-reactive Savings Goal Art (0% -> 50% -> 100%).
 */
export const GoalStageArt: React.FC<{
  style: GoalArtStyle;
  percent: number;
  size?: number;
}> = ({ style, percent, size = 46 }) => {
  const stage = percent >= 100 ? 3 : percent >= 50 ? 2 : percent > 0 ? 1 : 0;

  if (style === 'jar') {
    const fillHeight = stage === 0 ? 0 : stage === 1 ? 10 : stage === 2 ? 19 : 28;
    return (
      <svg width={size} height={size} viewBox="0 0 56 56" fill="none" aria-hidden="true">
        <rect x="19" y="6" width="18" height="6" rx="2" fill="#F9A8D4" stroke="#BE185D" strokeWidth="2" />
        <rect x="12" y="13" width="32" height="36" rx="9" fill="#FFF1F5" stroke="#DB2777" strokeWidth="2.2" />
        {fillHeight > 0 && (
          <rect
            x="14.5"
            y={46.5 - fillHeight}
            width="27"
            height={fillHeight}
            rx="6"
            fill={stage === 3 ? '#6EE7B7' : '#FBCFE8'}
          />
        )}
        {stage >= 1 && <circle cx="23" cy="40" r="3.5" fill="#FDE047" stroke="#B45309" strokeWidth="1.4" />}
        {stage >= 2 && <circle cx="33" cy="36" r="3.5" fill="#FDE047" stroke="#B45309" strokeWidth="1.4" />}
        {stage >= 3 && <circle cx="27" cy="28" r="3.5" fill="#FDE047" stroke="#B45309" strokeWidth="1.4" />}
        <circle cx="22" cy="26" r="1.4" fill="#3A2234" />
        <circle cx="34" cy="26" r="1.4" fill="#3A2234" />
      </svg>
    );
  }

  if (style === 'plant') {
    return (
      <svg width={size} height={size} viewBox="0 0 56 56" fill="none" aria-hidden="true">
        <path d="M18 35H38L35 49H21L18 35Z" fill="#FDE68A" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
        <rect x="16" y="31" width="24" height="5.5" rx="2.5" fill="#FCD34D" stroke="#B45309" strokeWidth="1.8" />
        {stage >= 1 && (
          <path d="M28 31V22" stroke="#047857" strokeWidth="2.8" strokeLinecap="round" />
        )}
        {stage >= 1 && (
          <path d="M28 26 C21 26 18 21 22 18 C26 18 28 21 28 26Z" fill="#34D399" stroke="#047857" strokeWidth="1.6" />
        )}
        {stage >= 2 && (
          <path d="M28 23 C35 23 38 18 34 15 C30 15 28 18 28 23Z" fill="#6EE7B7" stroke="#047857" strokeWidth="1.6" />
        )}
        {stage >= 3 && (
          <g transform="translate(28 13)">
            <circle cx="0" cy="-4" r="3.5" fill="#F9A8D4" />
            <circle cx="4" cy="0" r="3.5" fill="#FBCFE8" />
            <circle cx="-4" cy="0" r="3.5" fill="#FBCFE8" />
            <circle cx="0" cy="4" r="3.5" fill="#F9A8D4" />
            <circle cx="0" cy="0" r="2.2" fill="#FDE047" />
          </g>
        )}
      </svg>
    );
  }

  // snowman milestone builder
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <ellipse cx="28" cy="49" rx="18" ry="4" fill="#BFDBFE" />
      <circle cx="28" cy="39" r="10.5" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="2" />
      {stage >= 1 && <circle cx="28" cy="24" r="8" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="2" />}
      {stage >= 2 && <rect x="20" y="29" width="16" height="4.5" rx="2.2" fill="#2563EB" />}
      {stage >= 3 && (
        <>
          <path d="M21 19 C21 12 35 12 35 19 Z" fill="#60A5FA" stroke="#1D4ED8" strokeWidth="1.6" />
          <circle cx="28" cy="11" r="2.8" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.5" />
        </>
      )}
      {stage >= 1 && (
        <>
          <circle cx="25" cy="23.5" r="1.2" fill="#0F172A" />
          <circle cx="31" cy="23.5" r="1.2" fill="#0F172A" />
        </>
      )}
    </svg>
  );
};
