/**
 * Pure Deterministic SVG Path Sampler (Zero DOM Dependency)
 * Supports M/m, L/l, H/h, V/v, Q/q, C/c, Z/z commands for SSR & Remotion determinism.
 */

import { clamp } from '../../lib/anim';

export interface PathSample {
  x: number;
  y: number;
  angleDeg: number;
  length: number;
}

interface PolyPoint {
  x: number;
  y: number;
  dist: number;
}

function tokenizePath(d: string): string[] {
  const matches = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);
  return matches ?? [];
}

function isCmd(tok: string): boolean {
  return /^[a-zA-Z]$/.test(tok);
}

/**
 * Flatten an SVG path string into an arc-length-indexed polyline.
 */
export function flattenSvgPath(d: string, subdivisions = 24): PolyPoint[] {
  const tokens = tokenizePath(d);
  const pts: PolyPoint[] = [];
  let idx = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let startX = 0;
  let startY = 0;
  let totalDist = 0;

  const pushPt = (x: number, y: number) => {
    if (pts.length === 0) {
      pts.push({ x, y, dist: 0 });
    } else {
      const prev = pts[pts.length - 1];
      const dSeg = Math.hypot(x - prev.x, y - prev.y);
      if (dSeg > 1e-4) {
        totalDist += dSeg;
        pts.push({ x, y, dist: totalDist });
      }
    }
  };

  const nextNum = (): number => {
    if (idx >= tokens.length) return 0;
    return Number.parseFloat(tokens[idx++]) || 0;
  };

  while (idx < tokens.length) {
    if (isCmd(tokens[idx])) {
      cmd = tokens[idx++];
    }
    switch (cmd) {
      case 'M':
      case 'm': {
        const nx = nextNum();
        const ny = nextNum();
        cx = cmd === 'm' ? cx + nx : nx;
        cy = cmd === 'm' ? cy + ny : ny;
        startX = cx;
        startY = cy;
        pushPt(cx, cy);
        cmd = cmd === 'm' ? 'l' : 'L';
        break;
      }
      case 'L':
      case 'l': {
        const nx = nextNum();
        const ny = nextNum();
        cx = cmd === 'l' ? cx + nx : nx;
        cy = cmd === 'l' ? cy + ny : ny;
        pushPt(cx, cy);
        break;
      }
      case 'H':
      case 'h': {
        const nx = nextNum();
        cx = cmd === 'h' ? cx + nx : nx;
        pushPt(cx, cy);
        break;
      }
      case 'V':
      case 'v': {
        const ny = nextNum();
        cy = cmd === 'v' ? cy + ny : ny;
        pushPt(cx, cy);
        break;
      }
      case 'Q':
      case 'q': {
        const x0 = cx;
        const y0 = cy;
        const x1Raw = nextNum();
        const y1Raw = nextNum();
        const x2Raw = nextNum();
        const y2Raw = nextNum();
        const x1 = cmd === 'q' ? x0 + x1Raw : x1Raw;
        const y1 = cmd === 'q' ? y0 + y1Raw : y1Raw;
        const x2 = cmd === 'q' ? x0 + x2Raw : x2Raw;
        const y2 = cmd === 'q' ? y0 + y2Raw : y2Raw;
        for (let s = 1; s <= subdivisions; s++) {
          const t = s / subdivisions;
          const mt = 1 - t;
          const px = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
          const py = mt * mt * y0 + 2 * mt * t * y1 + t * t * y2;
          pushPt(px, py);
        }
        cx = x2;
        cy = y2;
        break;
      }
      case 'C':
      case 'c': {
        const x0 = cx;
        const y0 = cy;
        const x1Raw = nextNum();
        const y1Raw = nextNum();
        const x2Raw = nextNum();
        const y2Raw = nextNum();
        const x3Raw = nextNum();
        const y3Raw = nextNum();
        const x1 = cmd === 'c' ? x0 + x1Raw : x1Raw;
        const y1 = cmd === 'c' ? y0 + y1Raw : y1Raw;
        const x2 = cmd === 'c' ? x0 + x2Raw : x2Raw;
        const y2 = cmd === 'c' ? y0 + y2Raw : y2Raw;
        const x3 = cmd === 'c' ? x0 + x3Raw : x3Raw;
        const y3 = cmd === 'c' ? y0 + y3Raw : y3Raw;
        for (let s = 1; s <= subdivisions; s++) {
          const t = s / subdivisions;
          const mt = 1 - t;
          const px =
            mt * mt * mt * x0 +
            3 * mt * mt * t * x1 +
            3 * mt * t * t * x2 +
            t * t * t * x3;
          const py =
            mt * mt * mt * y0 +
            3 * mt * mt * t * y1 +
            3 * mt * t * t * y2 +
            t * t * t * y3;
          pushPt(px, py);
        }
        cx = x3;
        cy = y3;
        break;
      }
      case 'Z':
      case 'z': {
        cx = startX;
        cy = startY;
        pushPt(cx, cy);
        break;
      }
      default: {
        // Safely advance unknown tokens to guarantee termination
        idx++;
        break;
      }
    }
  }

  return pts.length > 0 ? pts : [{ x: 0, y: 0, dist: 0 }];
}

/**
 * Sample position and tangent angle (degrees) at normalized arc-length `u in [0, 1]`.
 */
export function samplePathAt(d: string, u: number, subdivisions = 24): PathSample {
  const pts = flattenSvgPath(d, subdivisions);
  const totalLen = pts[pts.length - 1].dist;
  if (pts.length === 1 || totalLen <= 1e-4) {
    return { x: pts[0].x, y: pts[0].y, angleDeg: 0, length: 0 };
  }

  const target = clamp(u) * totalLen;
  let lo = 0;
  let hi = pts.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].dist <= target) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const p0 = pts[lo];
  const p1 = pts[hi];
  const segLen = Math.max(1e-6, p1.dist - p0.dist);
  const localT = clamp((target - p0.dist) / segLen);
  const x = p0.x + (p1.x - p0.x) * localT;
  const y = p0.y + (p1.y - p0.y) * localT;
  const angleDeg = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;

  return { x, y, angleDeg, length: totalLen };
}

/**
 * Build a polyline SVG path string covering normalized arc-length `[uStart, uEnd]`.
 */
export function slicePathPolyline(
  d: string,
  uStart: number,
  uEnd: number,
  steps = 16
): string {
  const a = clamp(uStart);
  const b = clamp(uEnd);
  if (b - a <= 1e-4) return '';
  const segs: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = a + ((b - a) * i) / steps;
    const p = samplePathAt(d, u, 20);
    segs.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`);
  }
  return segs.join(' ');
}
