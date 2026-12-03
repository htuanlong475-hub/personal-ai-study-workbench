/**
 * 几何基础库（3D 点 / 正交投影 / 路径 / 凸包 / 多边形）。
 *
 * 来源：原 bio-assets-remotion/src/lib/geometry.ts，2026-11-20 并入 V11 素材库，
 * 供 _parts/ 下的原子零件（TubePath / DNABase / DNABasePair 等）使用。
 * 与 lib/anim.ts 的分工：anim 管时间，geometry 管空间。
 */

/**
 * 几何基础库：向量、缓动、多边形、路径。
 * 所有结构坐标都由数学参数生成，组件里不出现硬编码的场景坐标。
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const TAU = Math.PI * 2;

export const clamp = (v: number, lo: number, hi: number): number =>
  v < lo ? lo : v > hi ? hi : v;

export const clamp01 = (v: number): number => clamp(v, 0, 1);

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const invLerp = (a: number, b: number, v: number): number =>
  a === b ? 0 : (v - a) / (b - a);

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

export const easeInCubic = (t: number): number => t * t * t;

// 注意：角度换算统一用 lib/anim 的 deg/rad（deg: 度→弧度，rad: 弧度→度）。
// 这里原来也定义了一份，但语义是反的，属于同名不同义的陷阱，已删除。

export const v2 = (x: number, y: number): Vec2 => ({ x, y });

export const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

export const add3 = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.x + b.x,
  y: a.y + b.y,
  z: a.z + b.z,
});

export const sub3 = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.x - b.x,
  y: a.y - b.y,
  z: a.z - b.z,
});

export const scale3 = (a: Vec3, k: number): Vec3 => ({
  x: a.x * k,
  y: a.y * k,
  z: a.z * k,
});

export const add2 = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });

export const sub2 = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });

export const scale2 = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, y: a.y * k });

export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  z: lerp(a.z, b.z, t),
});

export const length3 = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);

export function normalize3(a: Vec3): Vec3 {
  const len = length3(a);
  if (len < 1e-9) return { x: 1, y: 0, z: 0 };
  return { x: a.x / len, y: a.y / len, z: a.z / len };
}

export function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/** 正交投影：屏幕平面为 XY，z 只参与深度排序与明暗，因此结构不会被透视拉扯。 */
export const project = (v: Vec3): Vec2 => ({ x: v.x, y: v.y });

const fmt = (n: number): string => {
  const rounded = Math.round(n * 1000) / 1000;
  return Object.is(rounded, -0) ? '0' : String(rounded);
};

export function pointsToPath(points: Vec2[], close = false): string {
  if (points.length === 0) return '';
  let d = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`;
  for (let i = 1; i < points.length; i += 1) {
    d += ` L ${fmt(points[i].x)} ${fmt(points[i].y)}`;
  }
  return close ? `${d} Z` : d;
}

export function pointsToPolygon(points: Vec2[]): string {
  return pointsToPath(points, true);
}

/** 安德鲁单调链凸包，用于把多个环合并成嘌呤/嘧啶的并环轮廓。 */
export function convexHull(points: Vec2[]): Vec2[] {
  const pts = points.slice().sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  if (pts.length <= 2) return pts;

  const cross = (o: Vec2, a: Vec2, b: Vec2): number =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Vec2[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 1e-9) {
      lower.pop();
    }
    lower.push(p);
  }

  const upper: Vec2[] = [];
  for (let i = pts.length - 1; i >= 0; i -= 1) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 1e-9) {
      upper.pop();
    }
    upper.push(p);
  }

  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

export interface Bounds2 {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

export function boundsOf(points: Vec2[]): Bounds2 {
  if (points.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0, centerX: 0, centerY: 0 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

/** 把一组点整体平移，使包围盒中心落到原点。 */
export function centerPoints(points: Vec2[]): Vec2[] {
  const b = boundsOf(points);
  return points.map((p) => ({ x: p.x - b.centerX, y: p.y - b.centerY }));
}

/**
 * 正多边形顶点，rot 为第一个顶点的角度。
 * 用于拼接嘌呤/嘧啶的环结构。
 */
export function ngon(
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  rot = 0,
  scaleX = 1,
  scaleY = 1,
): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < sides; i += 1) {
    const a = rot + (i / sides) * TAU;
    pts.push({ x: cx + Math.cos(a) * radius * scaleX, y: cy + Math.sin(a) * radius * scaleY });
  }
  return pts;
}

export function arcPoints(
  cx: number,
  cy: number,
  radius: number,
  from: number,
  to: number,
  steps: number,
): Vec2[] {
  const pts: Vec2[] = [];
  const count = Math.max(2, Math.round(steps));
  for (let i = 0; i < count; i += 1) {
    const a = lerp(from, to, i / (count - 1));
    pts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  return pts;
}
