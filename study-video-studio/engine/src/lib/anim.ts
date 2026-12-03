/**
 * 纯函数时间/插值库（兼容 V4.0 Foundry 与 Motion V2）。
 *
 * 约束（Remotion 可重复渲染硬要求）：
 *   - 不使用随机数、不使用 Date / performance.now、不使用 spring 过冲；
 *   - 每个函数只依赖入参；同一帧永远得到同一结果，可从任意帧独立渲染。
 */

export const clamp = (x: number, a = 0, b = 1): number => {
  if (Number.isNaN(x)) return a;
  return Math.min(b, Math.max(a, x));
};

export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/** 线性进度 0–1 */
export const prog = (t: number, a: number, b: number): number =>
  b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a), 0, 1);

export const easeInOutQuad = (k: number): number => {
  const x = clamp(k);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

export const easeOutQuad = (k: number): number => {
  const x = clamp(k);
  return 1 - (1 - x) * (1 - x);
};

export const easeOutCubic = (k: number): number => {
  const x = clamp(k);
  return 1 - Math.pow(1 - x, 3);
};

export const easeInOutCubic = (k: number): number => {
  const x = clamp(k);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const easeInQuad = (k: number): number => {
  const x = clamp(k);
  return x * x;
};

/**
 * 三次平滑：支持 1 参 `smoothstep(t)` 与 3 参 `smoothstep(edge0, edge1, x)`（含 edge0 > edge1）。
 */
export function smoothstep(t: number): number;
export function smoothstep(edge0: number, edge1: number, x: number): number;
export function smoothstep(edge0OrT: number, edge1?: number, x?: number): number {
  if (edge1 === undefined || x === undefined) {
    const t = clamp(edge0OrT, 0, 1);
    return t * t * (3 - 2 * t);
  }
  const t =
    edge0OrT === edge1
      ? x >= edge1
        ? 1
        : 0
      : clamp((x - edge0OrT) / (edge1 - edge0OrT), 0, 1);
  return t * t * (3 - 2 * t);
}

export type EaseFn = (k: number) => number;

/** 带缓动的时间窗：t 在 [a,b] 内返回缓动后的 0–1 */
export const at = (t: number, a: number, b: number, fn: EaseFn = easeInOutQuad): number =>
  fn(prog(t, a, b));

/** 0 → 1 → 0 的显隐窗 */
export const win = (t: number, a: number, b: number, d = 0.36): number =>
  Math.min(at(t, a, a + d), 1 - at(t, b - d, b));

/** 确定性的整数散列；种子固定 → 每次渲染一致 */
export function hash(n: number, seed = 0): number {
  let h = Math.imul((n | 0) ^ Math.imul(seed | 0, 0x9e3779b1), 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** 吸附到网格 */
export const snap = (v: number, m = 120): number => Math.round(v / m) * m;

/** 角度 → 弧度 */
export const rad = (d: number): number => (d * Math.PI) / 180;

/** 弧度 → 角度 */
export const deg = (r: number): number => (r * 180) / Math.PI;

/** 圆上一点（弧度输入，返回 {x, y} 对象，兼容 V4.0 资产） */
export const polar = (cx: number, cy: number, r: number, angleRad: number): { x: number; y: number } => ({
  x: cx + r * Math.cos(angleRad),
  y: cy + r * Math.sin(angleRad),
});

/** 圆上一点（角度输入，返回 [x, y] 元组，供 Motion V2 使用） */
export const polarDeg = (
  cx: number,
  cy: number,
  r: number,
  angleDeg: number,
): [number, number] => {
  const angleRad = (angleDeg * Math.PI) / 180;
  return [cx + r * Math.cos(angleRad), cy + r * Math.sin(angleRad)];
};

/** 保留 n 位小数（无单位字符串，处理 -0，避免 f64 尾数把 SVG path 撑长） */
export const px = (v: number, n = 2): string => {
  const f = Math.pow(10, n);
  const rounded = Math.round(v * f) / f;
  return String(Object.is(rounded, -0) || rounded === 0 ? 0 : rounded);
};
