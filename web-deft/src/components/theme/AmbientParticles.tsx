import React from 'react';
import { useTheme } from '@/contexts/ThemeContext';

const PARTICLE_SEEDS = [
  { left: 6, delay: 0, dur: 11, size: 10 },
  { left: 14, delay: 2.1, dur: 14, size: 8 },
  { left: 23, delay: 4.5, dur: 12, size: 12 },
  { left: 32, delay: 1.2, dur: 15, size: 9 },
  { left: 41, delay: 5.8, dur: 13, size: 11 },
  { left: 50, delay: 3.0, dur: 11.5, size: 8 },
  { left: 59, delay: 0.7, dur: 14.5, size: 13 },
  { left: 68, delay: 4.1, dur: 12.5, size: 9 },
  { left: 77, delay: 2.4, dur: 15.5, size: 11 },
  { left: 85, delay: 6.2, dur: 13.5, size: 8 },
  { left: 93, delay: 1.6, dur: 12.2, size: 10 },
  { left: 28, delay: 7.0, dur: 14.2, size: 9 },
  { left: 63, delay: 6.8, dur: 11.8, size: 10 },
  { left: 46, delay: 8.1, dur: 15, size: 12 },
];

/**
 * Lightweight pure-CSS ambient particle layer (snow, petals, sparkles, bubbles).
 * Respects `ambientFxEnabled` user toggle AND OS `prefers-reduced-motion: reduce`.
 */
export const AmbientParticles: React.FC = () => {
  const { activePack, ambientFxEnabled, theme } = useTheme();
  const fx = activePack.skin.ambientFx;

  if (!ambientFxEnabled || fx === 'none') return null;

  return (
    <div
      aria-hidden="true"
      data-testid="ambient-particles"
      data-fx-type={fx}
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden"
    >
      {PARTICLE_SEEDS.map((p, idx) => {
        if (fx === 'snow') {
          return (
            <span
              key={idx}
              className="deft-ambient-particle absolute -top-4 rounded-full"
              style={{
                left: `${p.left}%`,
                width: p.size * 0.75,
                height: p.size * 0.75,
                opacity: 0,
                backgroundColor: theme === 'dark' ? 'rgba(219, 234, 254, 0.7)' : 'rgba(255, 255, 255, 0.92)',
                boxShadow: theme === 'dark' ? '0 0 6px rgba(147, 197, 253, 0.5)' : '0 0 5px rgba(147, 197, 253, 0.75)',
                animation: `deftSnowFall ${p.dur}s linear ${p.delay}s infinite both`,
              }}
            />
          );
        }

        if (fx === 'petals') {
          const isAutumn = activePack.id === 'autumn-study';
          const fill = isAutumn
            ? idx % 2 === 0
              ? '#e59a54'
              : '#d97736'
            : idx % 2 === 0
              ? '#f9a8d4'
              : '#fda4af';
          return (
            <span
              key={idx}
              className="deft-ambient-particle absolute -top-4"
              style={{
                left: `${p.left}%`,
                width: p.size,
                height: p.size * 0.65,
                backgroundColor: fill,
                borderRadius: '60% 10% 60% 10%',
                opacity: 0,
                animation: `deftPetalDrift ${p.dur + 2}s ease-in-out ${p.delay}s infinite both`,
              }}
            />
          );
        }

        if (fx === 'sparkles') {
          const topPct = 6 + ((idx * 19) % 82);
          const color = idx % 3 === 0 ? '#f472b6' : idx % 3 === 1 ? '#a78bfa' : '#38bdf8';
          return (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              className="deft-ambient-particle absolute"
              style={{
                left: `${p.left}%`,
                top: `${topPct}%`,
                width: p.size + 4,
                height: p.size + 4,
                animation: `deftTwinkle ${2.8 + (idx % 4) * 0.7}s ease-in-out ${p.delay * 0.5}s infinite`,
              }}
            >
              <path
                d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"
                fill={color}
                opacity="0.72"
              />
            </svg>
          );
        }

        // bubbles
        return (
          <span
            key={idx}
            className="deft-ambient-particle absolute bottom-0 rounded-full border"
            style={{
              left: `${p.left}%`,
              width: p.size + 6,
              height: p.size + 6,
              borderColor: 'var(--brand-border)',
              backgroundColor: 'rgba(255, 255, 255, 0.16)',
              animation: `deftBubbleRise ${p.dur + 3}s ease-in-out ${p.delay}s infinite`,
            }}
          />
        );
      })}
    </div>
  );
};
