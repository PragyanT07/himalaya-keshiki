import type { SyntheticEvent } from 'react';

export const FALLBACK_PEAK_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800'%3E%3Cdefs%3E%3ClinearGradient id='sky' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0%25' stop-color='%23090B10'/%3E%3Cstop offset='100%25' stop-color='%2311192E'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1200' height='800' fill='url(%23sky)'/%3E%3Cpath d='M0 640 L240 420 L390 520 L610 240 L840 480 L1010 350 L1200 580 L1200 800 L0 800 Z' fill='%23090B10' stroke='%23C69214' stroke-width='2' stroke-opacity='0.5'/%3E%3Cpath d='M610 240 L670 360 L600 390 L550 340 Z' fill='%23F9F9FB' fill-opacity='0.14'/%3E%3Ccircle cx='960' cy='180' r='34' fill='none' stroke='%23D9381E' stroke-width='2' stroke-opacity='0.65'/%3E%3Ctext x='600' y='710' text-anchor='middle' fill='%23C69214' font-family='monospace' font-size='20' letter-spacing='6'%3EHIMALAYA KESHIKI ARCHIVE%3C/text%3E%3C/svg%3E";

export function isCustomPhotoUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return false;
  if (url.includes('images.unsplash.com')) return false;
  return true;
}

export function handleImageError(e: SyntheticEvent<HTMLImageElement>): void {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied === 'true') return;
  img.dataset.fallbackApplied = 'true';
  img.src = FALLBACK_PEAK_SVG;
}
