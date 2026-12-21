import React from 'react';
import { useTheme } from '@/contexts/ThemeContext';

const BURST_ITEMS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const dist = 70 + (i % 3) * 38;
  return {
    tx: Math.round(Math.cos(angle) * dist),
    ty: Math.round(Math.sin(angle) * dist - 40),
    rot: (i % 2 === 0 ? 1 : -1) * (120 + (i % 4) * 45),
    delay: (i % 4) * 0.04,
  };
});

/**
 * Brief 1.4s celebration burst triggered on milestone achievements (e.g. 100% goal / income).
 */
export const CelebrationOverlay: React.FC = () => {
  const { activePack, celebrationSeq, ambientFxEnabled } = useTheme();
  const type = activePack.skin.celebrationFx;

  if (!ambientFxEnabled || celebrationSeq === 0 || type === 'none') return null;

  return (
    <div
      key={celebrationSeq}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center overflow-hidden"
    >
      {BURST_ITEMS.map((item, idx) => {
        const style = {
          '--tx': `${item.tx}px`,
          '--ty': `${item.ty}px`,
          '--rot': `${item.rot}deg`,
          animation: `deftCelebratePop 1.25s cubic-bezier(0.22, 1, 0.36, 1) ${item.delay}s forwards`,
        } as React.CSSProperties;

        if (type === 'hearts') {
          const fill = idx % 2 === 0 ? '#f472b6' : '#fb7185';
          return (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              className="deft-celebrate-particle absolute h-5 w-5"
              style={style}
            >
              <path
                d="M12 20C12 20 4 14.8 4 9.2C4 6.5 6.2 4.5 8.7 4.5C10.2 4.5 11.4 5.3 12 6.4C12.6 5.3 13.8 4.5 15.3 4.5C17.8 4.5 20 6.5 20 9.2C20 14.8 12 20 12 20Z"
                fill={fill}
              />
            </svg>
          );
        }

        const colors = ['#2563eb', '#f472b6', '#facc15', '#34d399', '#a78bfa'];
        return (
          <span
            key={idx}
            className="deft-celebrate-particle absolute h-3 w-3 rounded-[4px]"
            style={{
              ...style,
              backgroundColor:
                type === 'snow'
                  ? '#93c5fd'
                  : type === 'petals'
                    ? '#f9a8d4'
                    : colors[idx % colors.length],
              borderRadius: type === 'petals' ? '60% 10% 60% 10%' : type === 'snow' ? '9999px' : '4px',
            }}
          />
        );
      })}
    </div>
  );
};
