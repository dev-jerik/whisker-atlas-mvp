import type { LayoutTile } from "../types";

export function filterTiles(
  tiles: readonly LayoutTile[],
  eligibleIds: readonly string[],
): LayoutTile[] {
  const eligible = new Set(eligibleIds);
  return tiles.filter((tile) => eligible.has(tile.id));
}

export function scaleTiles(
  tiles: readonly LayoutTile[],
  fromW: number,
  fromH: number,
  toW: number,
  toH: number,
): LayoutTile[] {
  if (fromW <= 0 || fromH <= 0) return tiles.map((tile) => ({ ...tile }));
  const scale = Math.min(toW / fromW, toH / fromH);
  const offsetX = (toW - fromW * scale) / 2;
  const offsetY = (toH - fromH * scale) / 2;
  return tiles.map((tile) => ({
    ...tile,
    x: tile.x * scale + offsetX,
    y: tile.y * scale + offsetY,
    w: tile.w * scale,
    h: tile.h * scale,
    scale: tile.scale * scale,
  }));
}