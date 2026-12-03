import { ngon, pointsToPath } from '../../../lib/geometry';
import { MOD_TAG_CONFIG } from './modificationTagConfig';

export function computeModificationTagGeometry(input: { width: number; height: number }) {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5 - 24;
  const r = MOD_TAG_CONFIG.SIZE * 0.5;

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    r,
    stemPath: pointsToPath([
      { x: cx, y: cy + r },
      { x: cx, y: cy + r + MOD_TAG_CONFIG.STEM_LENGTH },
    ]),
    diamondPath: pointsToPath(ngon(cx, cy, r * 1.15, 4, 0), true),
    hexPath: pointsToPath(ngon(cx, cy, r * 1.05, 6, Math.PI / 6), true),
  };
}
