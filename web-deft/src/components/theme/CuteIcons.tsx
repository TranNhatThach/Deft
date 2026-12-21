import React from 'react';

interface CuteIconProps {
  name?: string | null;
  size?: number;
  className?: string;
}

/**
 * Phase 3: Illustrated Kawaii/Pastel SVG Icon Pack.
 * Uniform rounded outline + pastel fill style matching sticker/cute themes.
 * Returns null for keys not in the curated set so caller falls back to Lucide cleanly.
 */
export const CUTE_ICON_KEYS = new Set([
  'utensils',
  'coffee',
  'car',
  'shopping-bag',
  'shoppingBag',
  'gamepad-2',
  'gamepad2',
  'wallet',
  'target',
  'home',
  'receipt',
  'trending-up',
  'trendingUp',
  'heart',
  'briefcase',
  'gift',
  'book-open',
  'layout-dashboard',
  'arrow-right-left',
  'pie-chart',
  'bar-chart-3',
  'bell',
  'inbox',
  'settings',
  'credit-card',
]);

export const CuteSvgIcon: React.FC<CuteIconProps> = ({ name, size = 18, className }) => {
  if (!name || !CUTE_ICON_KEYS.has(name)) return null;

  const normalized =
    name === 'shoppingBag'
      ? 'shopping-bag'
      : name === 'gamepad2'
        ? 'gamepad-2'
        : name === 'trendingUp'
          ? 'trending-up'
          : name;

  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    className,
    'aria-hidden': true as const,
  };

  switch (normalized) {
    case 'utensils':
      return (
        <svg {...common}>
          <path d="M5 11H19C19 15.5 16 19 12 19C8 19 5 15.5 5 11Z" fill="#FED7AA" stroke="#C2410C" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M3 11H21" stroke="#C2410C" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9 6C9 7.2 8 7.5 8 8.7M12 5C12 6.5 11 7 11 8.7M15 6C15 7.2 14 7.5 14 8.7" stroke="#F97316" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="10" cy="14" r="0.9" fill="#9A3412" />
          <circle cx="14" cy="14" r="0.9" fill="#9A3412" />
        </svg>
      );
    case 'coffee':
      return (
        <svg {...common}>
          <rect x="6" y="8" width="10" height="11" rx="3" fill="#FBCFE8" stroke="#9D174D" strokeWidth="1.8" />
          <path d="M16 10.5H18C19.4 10.5 20.5 11.6 20.5 13C20.5 14.4 19.4 15.5 18 15.5H16" stroke="#9D174D" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8.5 5C8.5 6.2 9.5 6.2 9.5 7M12.5 4.5C12.5 5.8 13.5 5.8 13.5 7" stroke="#EC4899" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="9.5" cy="13.5" r="0.9" fill="#831843" />
          <circle cx="12.5" cy="13.5" r="0.9" fill="#831843" />
        </svg>
      );
    case 'car':
      return (
        <svg {...common}>
          <path d="M4 13L6 8C6.5 6.8 7.5 6 8.8 6H15.2C16.5 6 17.5 6.8 18 8L20 13V17H4V13Z" fill="#BAE6FD" stroke="#0369A1" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="7.5" cy="17.5" r="2" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.8" />
          <circle cx="16.5" cy="17.5" r="2" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.8" />
          <path d="M7.5 10.5H16.5" stroke="#0369A1" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'shopping-bag':
      return (
        <svg {...common}>
          <path d="M6 8H18L19 19C19 20.1 18.1 21 17 21H7C5.9 21 5 20.1 5 19L6 8Z" fill="#DDD6FE" stroke="#6D28D9" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 8V6.5C9 4.8 10.3 3.5 12 3.5C13.7 3.5 15 4.8 15 6.5V8" stroke="#6D28D9" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="9.8" cy="13.5" r="0.9" fill="#5B21B6" />
          <circle cx="14.2" cy="13.5" r="0.9" fill="#5B21B6" />
        </svg>
      );
    case 'gamepad-2':
      return (
        <svg {...common}>
          <rect x="3" y="8" width="18" height="10" rx="5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.8" />
          <path d="M8 11.5V14.5M6.5 13H9.5" stroke="#B45309" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="15" cy="12" r="1" fill="#DB2777" />
          <circle cx="17.2" cy="14" r="1" fill="#2563EB" />
        </svg>
      );
    case 'wallet':
      return (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="13" rx="3.5" fill="#FBCFE8" stroke="#BE185D" strokeWidth="1.8" />
          <path d="M15 11H21V15H15C13.9 15 13 14.1 13 13C13 11.9 13.9 11 15 11Z" fill="#FFFFFF" stroke="#BE185D" strokeWidth="1.6" />
          <circle cx="15.5" cy="13" r="1" fill="#BE185D" />
        </svg>
      );
    case 'target':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" fill="#A7F3D0" stroke="#047857" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="5" fill="#FFFFFF" stroke="#047857" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2.2" fill="#F43F5E" />
        </svg>
      );
    case 'home':
      return (
        <svg {...common}>
          <path d="M4 11L12 4L20 11V19C20 20.1 19.1 21 18 21H6C4.9 21 4 20.1 4 19V11Z" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="9.5" y="13.5" width="5" height="7.5" rx="2" fill="#FBCFE8" stroke="#B45309" strokeWidth="1.5" />
        </svg>
      );
    case 'book-open':
      return (
        <svg {...common}>
          <path d="M4 6C4 5 5 4.5 6 4.5H11C11.6 4.5 12 5 12 5.6V19C12 18.2 11 17.5 10 17.5H5C4.4 17.5 4 17.1 4 16.5V6Z" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M20 6C20 5 19 4.5 18 4.5H13C12.4 4.5 12 5 12 5.6V19C12 18.2 13 17.5 14 17.5H19C19.6 17.5 20 17.1 20 16.5V6Z" fill="#EDE9FE" stroke="#6D28D9" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'receipt':
      return (
        <svg {...common}>
          <path d="M6 4H18V20L15.5 18L13 20L10.5 18L8 20L6 18V4Z" fill="#E0F2FE" stroke="#0369A1" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 9H15M9 13H13.5" stroke="#0284C7" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...common}>
          <path d="M12 20C12 20 4 14.8 4 9.2C4 6.5 6.2 4.5 8.7 4.5C10.2 4.5 11.4 5.3 12 6.4C12.6 5.3 13.8 4.5 15.3 4.5C17.8 4.5 20 6.5 20 9.2C20 14.8 12 20 12 20Z" fill="#FBCFE8" stroke="#BE185D" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'briefcase':
      return (
        <svg {...common}>
          <rect x="3.5" y="7.5" width="17" height="12" rx="3" fill="#BBF7D0" stroke="#15803D" strokeWidth="1.8" />
          <path d="M9 7.5V6C9 5 9.8 4 11 4H13C14.2 4 15 5 15 6V7.5" stroke="#15803D" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M3.5 12.5H20.5" stroke="#15803D" strokeWidth="1.5" />
        </svg>
      );
    case 'gift':
      return (
        <svg {...common}>
          <rect x="4" y="9" width="16" height="11" rx="2.5" fill="#FBCFE8" stroke="#BE185D" strokeWidth="1.8" />
          <path d="M12 9V20M4 13H20" stroke="#BE185D" strokeWidth="1.7" />
          <path d="M12 9C10 6 7 6.2 7.5 8C7.8 9 10 9 12 9ZM12 9C14 6 17 6.2 16.5 8C16.2 9 14 9 12 9Z" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
        </svg>
      );
    case 'credit-card':
      return (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="12" rx="3" fill="#E0E7FF" stroke="#4338CA" strokeWidth="1.8" />
          <path d="M3 10.5H21" stroke="#4338CA" strokeWidth="2" />
          <rect x="6" y="13.5" width="4" height="2" rx="1" fill="#F472B6" />
        </svg>
      );
    case 'layout-dashboard':
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2.5" fill="#FBCFE8" stroke="#BE185D" strokeWidth="1.7" />
          <rect x="13" y="3.5" width="7.5" height="5" rx="2" fill="#BAE6FD" stroke="#0369A1" strokeWidth="1.7" />
          <rect x="13" y="10.5" width="7.5" height="10" rx="2.5" fill="#DDD6FE" stroke="#6D28D9" strokeWidth="1.7" />
          <rect x="3.5" y="13" width="7.5" height="7.5" rx="2.5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.7" />
        </svg>
      );
    case 'arrow-right-left':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="4" fill="#E0F2FE" stroke="#0369A1" strokeWidth="1.7" />
          <path d="M7.5 9.5H16.5M14 7L16.5 9.5L14 12" stroke="#0284C7" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16.5 14.5H7.5M10 12L7.5 14.5L10 17" stroke="#DB2777" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'pie-chart':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.7" />
          <path d="M12 3.5V12H20.5C20.5 7.3 16.7 3.5 12 3.5Z" fill="#F9A8D4" stroke="#BE185D" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      );
    case 'bar-chart-3':
      return (
        <svg {...common}>
          <rect x="4" y="11" width="4" height="9" rx="1.8" fill="#BAE6FD" stroke="#0369A1" strokeWidth="1.6" />
          <rect x="10" y="5" width="4" height="15" rx="1.8" fill="#FBCFE8" stroke="#BE185D" strokeWidth="1.6" />
          <rect x="16" y="8" width="4" height="12" rx="1.8" fill="#A7F3D0" stroke="#047857" strokeWidth="1.6" />
        </svg>
      );
    case 'trending-up':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="4" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.7" />
          <path d="M6.5 15L10 11.5L13 14L17.5 9M14.5 9H17.5V12" stroke="#15803D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'bell':
    case 'inbox':
      return (
        <svg {...common}>
          <path d="M6.5 10C6.5 6.9 9 4.5 12 4.5C15 4.5 17.5 6.9 17.5 10V14.5L19.5 17H4.5L6.5 14.5V10Z" fill="#FEF08A" stroke="#A16207" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="19" r="1.8" fill="#F59E0B" stroke="#A16207" strokeWidth="1.4" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="7.5" fill="#EDE9FE" stroke="#6D28D9" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="3" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="1.7" />
          <circle cx="12" cy="4.5" r="1.2" fill="#A78BFA" />
          <circle cx="12" cy="19.5" r="1.2" fill="#A78BFA" />
          <circle cx="4.5" cy="12" r="1.2" fill="#A78BFA" />
          <circle cx="19.5" cy="12" r="1.2" fill="#A78BFA" />
        </svg>
      );
    default:
      return null;
  }
};
