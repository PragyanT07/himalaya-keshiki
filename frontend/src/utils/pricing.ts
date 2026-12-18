import type { Expedition } from '../types/api';

const EXCHANGE_RATE_STORAGE_KEY = 'hk_live_usd_jpy_rate_v1';
export const DEFAULT_USD_TO_JPY_RATE = 154;

let liveUsdToJpyRate: number = (() => {
  if (typeof window === 'undefined') return DEFAULT_USD_TO_JPY_RATE;
  try {
    const raw = localStorage.getItem(EXCHANGE_RATE_STORAGE_KEY);
    const parsed = raw ? Number(raw) : NaN;
    if (Number.isFinite(parsed) && parsed > 50 && parsed < 500) return parsed;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_USD_TO_JPY_RATE;
})();

export function getLiveUsdToJpyRate(): number {
  return liveUsdToJpyRate;
}

export function setLiveUsdToJpyRate(rate: number): void {
  if (!Number.isFinite(rate) || rate <= 50 || rate >= 500) return;
  liveUsdToJpyRate = rate;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(EXCHANGE_RATE_STORAGE_KEY, String(rate));
    } catch {
      // ignore storage errors
    }
  }
}

export function usdToJpy(usd: number): number {
  if (!Number.isFinite(usd) || usd <= 0) return 0;
  return Math.round(usd * liveUsdToJpyRate);
}

export function jpyToUsd(jpy: number): number {
  if (!Number.isFinite(jpy) || jpy <= 0) return 0;
  return Math.round(jpy / liveUsdToJpyRate);
}

/**
 * Resolves an accurate JPY amount from USD/JPY inputs using the live exchange rate.
 */
export function resolveAccurateJpy(usd: number, jpy: number): number {
  if (Number.isFinite(usd) && usd > 0) {
    return usdToJpy(usd);
  }
  return Number.isFinite(jpy) && jpy > 0 ? Math.round(jpy) : 0;
}

export function resolveAccurateUsd(usd: number, jpy: number): number {
  if (Number.isFinite(usd) && usd > 0) {
    return Math.round(usd);
  }
  return jpyToUsd(jpy);
}

/**
 * Safely resolves the "From" headline price for an expedition.
 * Prefers the 4-person tier (index 2 / groupSize '4'), then falls back gracefully
 * so PDF-imported or partially-edited dossiers never crash on missing tiers.
 */
export function fromPrice(exp: Pick<Expedition, 'pricingTiers'> | null | undefined): {
  usd: number;
  jpy: number;
} {
  const tiers = Array.isArray(exp?.pricingTiers) ? exp!.pricingTiers : [];
  const tier =
    tiers.find((t) => t.groupSize === '4') ?? tiers[2] ?? tiers[tiers.length - 1] ?? null;
  const usd = Number(tier?.priceUsd ?? 0);
  const jpy = Number(tier?.priceJpy ?? 0);
  return {
    usd: resolveAccurateUsd(usd, jpy),
    jpy: resolveAccurateJpy(usd, jpy),
  };
}
