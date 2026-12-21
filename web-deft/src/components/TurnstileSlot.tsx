import React, { useEffect, useRef } from 'react';

interface TurnstileSlotProps {
  onToken: (token: string | undefined) => void;
  resetKey?: number;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        },
      ) => string;
      remove?: (widgetId: string) => void;
      reset?: (widgetId: string) => void;
    };
  }
}

const SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim();

/**
 * Optional Cloudflare Turnstile integration slot.
 * Only renders and loads the Turnstile script when VITE_TURNSTILE_SITE_KEY is configured.
 * Server-side siteverify validation MUST enforce the submitted token in production.
 */
export const TurnstileSlot: React.FC<TurnstileSlotProps> = ({ onToken, resetKey = 0 }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!SITE_KEY || !containerRef.current) return;

    const mountWidget = () => {
      if (!containerRef.current || !window.turnstile || widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        callback: (token) => onToken(token),
        'expired-callback': () => onToken(undefined),
        'error-callback': () => onToken(undefined),
      });
    };

    let scriptEl: HTMLScriptElement | null = null;
    if (window.turnstile) {
      mountWidget();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-turnstile-loader="true"]',
      );
      if (!existing) {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.dataset.turnstileLoader = 'true';
        script.addEventListener('load', mountWidget);
        document.head.appendChild(script);
        scriptEl = script;
      } else {
        existing.addEventListener('load', mountWidget);
        scriptEl = existing;
      }
    }

    return () => {
      if (scriptEl) {
        scriptEl.removeEventListener('load', mountWidget);
      }
      if (widgetIdRef.current && window.turnstile?.remove) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [onToken]);

  useEffect(() => {
    if (resetKey === 0) return;
    onToken(undefined);
    if (widgetIdRef.current && window.turnstile?.reset) {
      window.turnstile.reset(widgetIdRef.current);
    }
  }, [resetKey, onToken]);

  if (!SITE_KEY) return null;

  return (
    <div className="mt-2">
      <div ref={containerRef} data-testid="turnstile-slot" />
    </div>
  );
};
