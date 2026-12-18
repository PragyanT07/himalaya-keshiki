import type { Expedition } from '../types/api';

export const USD_TO_JPY_RATE = 154;

export function usdToJpy(usd: number): number {
  if (!Number.isFinite(usd) || usd <= 0) return 0;
  return Math.round(usd * USD_TO_JPY_RATE);
}

export function jpyToUsd(jpy: number): number {
  if (!Number.isFinite(jpy) || jpy <= 0) return 0;
  return Math.round(jpy / USD_TO_JPY_RATE);
}

/**
 * Resolves an accurate JPY amount from USD/JPY inputs so currency toggling
 * never drifts due to stale DB values or coarse 1,000-yen rounding.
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
