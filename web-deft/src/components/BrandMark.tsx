import React from 'react';
import { LogoAccessoryBadge } from './theme/ThemeDecorations';

interface BrandMarkProps {
  size?: number;
  className?: string;
  withAccessory?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 28,
  className,
  withAccessory = true,
}) => (
  <span className={`relative inline-flex shrink-0 items-center justify-center ${className ?? ''}`}>
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        width="28"
        height="28"
        rx="8"
        style={{ fill: 'var(--brand-primary)' }}
      />
      <path
        d="M8.5 8.5H14C17.0376 8.5 19.5 10.9624 19.5 14C19.5 17.0376 17.0376 19.5 14 19.5H8.5V8.5Z"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect x="11.5" y="12.2" width="4.4" height="3.6" rx="1.1" fill="#BFDBFE" />
    </svg>
    {withAccessory && <LogoAccessoryBadge />}
  </span>
);
