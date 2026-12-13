import type { Expedition } from '../types/api';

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
  return {
    usd: Number(tier?.priceUsd ?? 0),
    jpy: Number(tier?.priceJpy ?? 0),
  };
}
