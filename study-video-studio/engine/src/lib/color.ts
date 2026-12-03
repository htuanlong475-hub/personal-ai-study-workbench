/**
 * 颜色工具：所有派生色（投影、背面、高光、嵌入标记）都从语义主色算出来，
 * 不允许在组件里出现硬编码的十六进制值 —— 保证主体颜色一致。
 */

import { C } from '../theme';

export type RGB = { r: number; g: number; b: number };

const cache = new Map<string, RGB>();

export const hexToRgb = (hex: string): RGB => {
  const hit = cache.get(hex);
  if (hit) return hit;
  const h = hex.replace('#', '').trim();
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  const v = Number.isNaN(n)
    ? { r: 17, g: 17, b: 17 }
    : { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  cache.set(hex, v);
  return v;
};

const toHex = (n: number): string => {
  const v = Math.round(Math.min(255, Math.max(0, n)));
  return v.toString(16).padStart(2, '0');
};

export const rgbToHex = ({ r, g, b }: RGB): string => `#${toHex(r)}${toHex(g)}${toHex(b)}`;

/** 线性混合：k=0 取 a，k=1 取 b */
export const mix = (a: string, b: string, k: number): string => {
  const ka = Math.min(1, Math.max(0, k));
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex({
    r: A.r + (B.r - A.r) * ka,
    g: A.g + (B.g - A.g) * ka,
    b: A.b + (B.b - A.b) * ka,
  });
};

/** 变暗（向 C.ink 混合）：用于投影层与背面 */
export const shade = (hex: string, k: number): string => mix(hex, C.ink, k);

/** 变亮（向 C.white 混合）：用于高光与「激活但未选中」的状态 */
export const tint = (hex: string, k: number): string => mix(hex, C.white, k);

/** 带 alpha 的 rgba 字符串（SVG 与 CSS 都能用） */
export const rgba = (hex: string, a: number): string => {
  const { r, g, b } = hexToRgb(hex);
  const clamped = Number(Math.min(1, Math.max(0, a)).toFixed(4));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
};

/** 感知亮度 0–1，用于判断该配深字还是浅字 */
export const luminance = (hex: string): number => {
  const { r, g, b } = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};

/**
 * 零件层（_parts/）及 Motion V2 统一别名
 */
export const darken = shade;
export const lighten = tint;
export const alpha = rgba;
export const withAlpha = rgba;
export const mixColor = mix;

/** 向暖调包豪斯纸色 C.paper 柔化混合 */
export const paperTint = (hex: string, amount: number): string => mix(hex, C.paper, amount);

/** 根据背景亮度自动选择最高对比度的 C.ink 或 C.white */
export const contrastInk = (bgHex: string): string => (luminance(bgHex) > 0.5 ? C.ink : C.white);

/** 向同亮度灰混合，用于「非高亮元素弱化」 */
export const desaturate = (hex: string, k: number): string => {
  const { r, g, b } = hexToRgb(hex);
  const gray = 0.299 * r + 0.587 * g + 0.114 * b;
  const ka = Math.min(1, Math.max(0, k));
  return rgbToHex({ r: r + (gray - r) * ka, g: g + (gray - g) * ka, b: b + (gray - b) * ka });
};

/**
 * 按深度（0 = 最远，1 = 最近）取带体积感的颜色。
 * 远端压暗并轻微去饱和，近端保持原色并略提亮 —— 教科书插图的「远侧背光」。
 */
export const depthTone = (hex: string, depth: number): string => {
  const d = Math.min(1, Math.max(0, depth));
  const shaded = desaturate(hex, 0.1 * (1 - d));
  return d > 0.5 ? tint(shaded, 0.05 * (d - 0.5) * 2) : shade(shaded, 0.16 * (0.5 - d) * 2);
};
