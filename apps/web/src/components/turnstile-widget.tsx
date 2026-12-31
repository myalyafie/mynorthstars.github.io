'use client';

import { useEffect, useRef } from 'react';

/**
 * Cloudflare Turnstile for public checkout forms (travel wizard + store cart).
 * The Worker requires a token whenever TURNSTILE_SECRET_KEY is configured
 * (fail-closed), so both checkouts must supply one. Without the site key the
 * widget renders nothing (local dev / preview).
 */
const RAW_TURNSTILE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
export const TURNSTILE_SITE_KEY = /^0x[0-9A-Za-z_-]+$/.test(RAW_TURNSTILE_KEY)
  ? RAW_TURNSTILE_KEY
  : '';

declare global {
  interface Window {
    turnstile?: {
      render: (
        element: HTMLElement | string,
        options: {
          siteKey: string;
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => number;
      reset: (widgetId: number | HTMLElement) => void;
    };
  }
}

export function TurnstileWidget({
  onToken,
  className
}: {
  /** Receives the fresh token, or null when it expires / errors. */
  onToken: (token: string | null) => void;
  className?: string;
}) {
  const holderRef = useRef<HTMLDivElement>(null);
  const renderedRef = useRef(false);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !holderRef.current) return;
    let cancelled = false;
    const render = () => {
      if (cancelled || renderedRef.current || !holderRef.current || !window.turnstile) return;
      renderedRef.current = true;
      window.turnstile.render(holderRef.current, {
        siteKey: TURNSTILE_SITE_KEY,
        callback: (token: string) => onTokenRef.current(token),
        'expired-callback': () => onTokenRef.current(null),
        'error-callback': () => onTokenRef.current(null)
      });
    };
    if (window.turnstile) {
      render();
    } else {
      let script = document.querySelector<HTMLScriptElement>('script[data-turnstile-api]');
      if (!script) {
        script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.dataset.turnstileApi = '1';
        document.head.appendChild(script);
      }
      script.addEventListener('load', render);
      return () => {
        cancelled = true;
        script?.removeEventListener('load', render);
      };
    }
    return () => {
      cancelled = true;
    };
  }, []);

  if (!TURNSTILE_SITE_KEY) return null;
  // Remount the widget (new `key`) to obtain a fresh single-use token.
  return <div ref={holderRef} className={className} data-turnstile-widget />;
}
