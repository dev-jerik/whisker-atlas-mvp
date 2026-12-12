import type { Area, LayoutTile } from "../types";

export const CAT_WIDTH = 32;
export const CAT_HEIGHT = 26;
export const COUPON_HEIGHT = 80;
export const LAYOUT_GAP = 14;

export function fontFor(name: string): number {
  const overflow = Math.max(0, name.length - 16);
  return Math.max(12, Math.round(20 - overflow * 0.5));
}

export function couponMetrics(name: string): {
  width: number;
  height: number;
  fontSize: number;
} {
  const fontSize = fontFor(name);
  const textWidth = name.length * fontSize * 0.62;
  return {
    width: Math.max(110, Math.ceil(34 + textWidth)),
    height: COUPON_HEIGHT,
    fontSize,
  };
}

interface MeasuredItem {
  id: string;
  width: number;
  height: number;
}

function overlaps(a: LayoutTile, b: LayoutTile, gap: number): boolean {
  return (
    a.x < b.x + b.w + gap &&
    b.x < a.x + a.w + gap &&
    a.y < b.y + b.h + gap &&
    b.y < a.y + a.h + gap
  );
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function findSpot(
  w: number,
  h: number,
  placed: readonly LayoutTile[],
  area: Area,
  gap: number,
  random: () => number,
  attempts: number,
): { x: number; y: number } | null {
  if (w <= 0 || h <= 0) return null;
  if (area.maxX <= area.minX || area.maxY <= area.minY) return null;

  const test = (x: number, y: number) => {
    const candidate: LayoutTile = { id: "", x, y, w, h, scale: 1 };
    return !placed.some((placedTile) => overlaps(candidate, placedTile, gap));
  };

  for (let i = 0; i < attempts; i += 1) {
    const x = area.minX + random() * Math.max(0, area.maxX - area.minX - w);
    const y = area.minY + random() * Math.max(0, area.maxY - area.minY - h);
    if (test(x, y)) return { x, y };
  }

  const step = 8;
  const candidates: { x: number; y: number }[] = [];
  for (let y = area.minY; y <= area.maxY - h; y += step) {
    for (let x = area.minX; x <= area.maxX - w; x += step) {
      candidates.push({ x, y });
    }
  }
  for (const candidate of shuffled(candidates, random)) {
    if (test(candidate.x, candidate.y)) return candidate;
  }
  return null;
}

/**
 * Place every coupon at a random position with one shared scale. If the
 * natural sizes do not fit, the whole layout scales down and retries; the
 * result is never a shelf/row layout. Returns an empty array only when even
 * the compact layout cannot fit the playground.
 */
export function scatterCoupons(
  items: readonly { id: string; name: string }[],
  area: Area,
  gap = LAYOUT_GAP,
  random: () => number = Math.random,
): LayoutTile[] {
  if (items.length === 0) return [];
  const measured: MeasuredItem[] = items.map((item) => {
    const metrics = couponMetrics(item.name);
    return { id: item.id, width: metrics.width, height: metrics.height };
  });

  const scales: number[] = [];
  let scale = 1;
  for (let i = 0; i < 40; i += 1) {
    scales.push(scale);
    if (scale <= 0.02) break;
    scale = Math.max(0.02, scale * 0.88);
  }

  for (const s of scales) {
    const placed: LayoutTile[] = [];
    const order = shuffled(measured.map((_, index) => index), random);
    let ok = true;

    for (const index of order) {
      const item = measured[index];
      const w = item.width * s;
      const h = item.height * s;
      const spot = findSpot(
        w,
        h,
        placed,
        area,
        gap * s,
        random,
        s <= 0.02 ? 3000 : 500,
      );
      if (!spot) {
        ok = false;
        break;
      }
      placed.push({ id: item.id, x: spot.x, y: spot.y, w, h, scale: s });
    }

    if (ok) return placed;
  }

  return [];
}