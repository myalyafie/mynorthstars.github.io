'use client';

// Live package prices from the admin-editable KV price map.
// The static catalogue in `@/catalogue` holds the build-time defaults; when an
// admin changes a price, `GET /api/packages/prices` returns the live values and
// the client overlays them on the displayed prices (checkout already reads the
// same KV map server-side).
import { useEffect, useState } from 'react';

export type LivePriceMap = Record<string, number>;

let cached: LivePriceMap | null = null;
let pending: Promise<LivePriceMap | null> | null = null;
const listeners = new Set<(prices: LivePriceMap) => void>();

export function fetchLivePackagePrices(): Promise<LivePriceMap | null> {
  if (cached) return Promise.resolve(cached);
  if (!pending) {
    pending = fetch('/api/packages/prices')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { packages?: Record<string, unknown> } | null) => {
        if (!data || !data.packages) return null;
        const map: LivePriceMap = {};
        for (const [id, value] of Object.entries(data.packages)) {
          const n = Number(value);
          if (Number.isFinite(n) && n > 0) map[id] = n;
        }
        cached = map;
        listeners.forEach((listener) => listener(map));
        return map;
      })
      .catch(() => null)
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

/** React hook: returns the live price map (or null while loading/unavailable). */
export function useLivePackagePrices(): LivePriceMap | null {
  const [prices, setPrices] = useState<LivePriceMap | null>(cached);
  useEffect(() => {
    let active = true;
    void fetchLivePackagePrices().then((map) => {
      if (active && map) setPrices(map);
    });
    const listener = (map: LivePriceMap) => {
      if (active) setPrices(map);
    };
    listeners.add(listener);
    return () => {
      active = false;
      listeners.delete(listener);
    };
  }, []);
  return prices;
}

/** Use the live admin price when one exists, otherwise the build-time default. */
export function livePriceFor(
  prices: LivePriceMap | null,
  id: string,
  fallback: number | null
): number | null {
  if (fallback === null) return null;
  const value = prices?.[id];
  return typeof value === 'number' && value > 0 ? value : fallback;
}

/** Return a copy of the product with its live price applied (when available). */
export function withLivePrice<T extends { id: string; myr: number | null }>(
  product: T,
  prices: LivePriceMap | null
): T {
  const myr = livePriceFor(prices, product.id, product.myr);
  return myr === product.myr ? product : { ...product, myr };
}
