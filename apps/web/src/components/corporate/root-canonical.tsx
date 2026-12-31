'use client';

import { useEffect } from 'react';

/**
 * The Cloudflare edge URL-rewrite serves the ecommerce section at the bare
 * domain root (URL unchanged), so the exported HTML carries the ecommerce
 * canonical (`/ecommerce/`). When the browser is actually on a root path,
 * point canonical / og:url / hreflang at the root URL instead — the root is
 * the canonical homepage entity and is listed in sitemap.xml.
 */
const ROOT_PATHS = new Set(['/', '/en/', '/ms/']);
const ROOT_ALTERNATES: Record<string, string> = {
  ar: '/',
  en: '/en/',
  ms: '/ms/',
  'x-default': '/'
};

export function RootCanonical() {
  useEffect(() => {
    const path = window.location.pathname;
    if (!ROOT_PATHS.has(path)) return;
    const origin = window.location.origin;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = origin + path;
    const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (ogUrl) ogUrl.content = origin + path;
    document
      .querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]')
      .forEach((link) => {
        const alt = ROOT_ALTERNATES[link.hreflang];
        if (alt) link.href = origin + alt;
      });
  }, []);
  return null;
}
