/**
 * BIO-PLASMID-001 · 环状质粒的参数定义
 *
 * 与 DNA 双螺旋共用同一套：语义色板、线宽档位、光照方向、透明度档位。
 * 两者视觉一致不是靠"抄一遍常量"，而是靠都从这里 / theme.ts 取值。
 */

import {C, LIGHT} from '../../../theme';

export type PlasmidMode = 'molecular' | 'functional';

export type PlasmidState = 'idle' | 'highlighted' | 'opened' | 'duplicated' | 'missing';

export const PLASMID_ASSET_ID = 'BIO-PLASMID-001';
export const PLASMID_ASSET_NAME = 'PlasmidCircular';

/**
 * 功能位点。
 * angle 约定：0° = 12 点方向，顺时针为正 —— 和钟面一致，写起来不用换算。
 * span 是该位点沿环占用的弧长（度），决定它"嵌进 DNA 多长一段"。
 */
export type FunctionalSite = {
  id: string;
  label: string;
  color: string;
  angle: number;
  span: number;
};

export type PlasmidSpec = {
  /** 外径（px），即整个质粒的显示直径 */
  size: number;
  /** DNA 主体色 */
  color: string;
  mode: PlasmidMode;
  state: PlasmidState;
  /** 状态推进度 0–1 */
  progress: number;

  /** 双轨间距：两条链中心线的距离 */
  trackGap: number;
  /** 单条轨的线宽 */
  trackWidth: number;
  /** 连接线数量（0 = 不画） */
  connectionCount: number;
  /** 连接线切向倾斜量，单位「一个间隔角」；用来暗示螺旋走向 */
  twist: number;
  /** 连接线不透明度倍率 */
  connectionOpacity: number;

  /** 功能位点表 */
  functionalSites: FunctionalSite[];
  /** 显示标签与引出线 */
  showLabels: boolean;
  /** 缺失状态的位点 id 列表 */
  missingIds: string[];

  /** 局部高亮：中心角与弧长 */
  highlightAngle: number;
  highlightSpan: number;
  highlightColor: string;

  /** 开口位置与开口宽度（度） */
  openAngle: number;
  openSpan: number;

  /** duplicated 状态：两份之间的分离位移（相对 size 的比例） */
  duplicateGap: number;

  /** 整体旋转相位（度） */
  spin: number;
  /** 绘制出现进度 0–1 */
  draw: number;
  /** 整体不透明度 */
  opacity: number;

  /** 投影层 */
  shadow: boolean;
  /** 立体层（投影 + 高光 + 内阴影） */
  depth3d: boolean;
};

/** 默认三个功能位点，颜色按规范语义指派，不可随意更换 */
export const DEFAULT_FUNCTIONAL_SITES: FunctionalSite[] = [
  {id: 'ars', label: 'ARS', color: C.teal, angle: 305, span: 26},
  {id: 'cen', label: 'CEN', color: C.yellow, angle: 55, span: 26},
  {id: 'tel', label: 'TEL', color: C.purple, angle: 180, span: 20},
];

export const PLASMID_DEFAULTS: PlasmidSpec = {
  size: 480,
  color: C.blue,
  mode: 'molecular',
  state: 'idle',
  progress: 1,

  trackGap: 22,
  trackWidth: 8,
  connectionCount: 56,
  twist: 0.52,
  connectionOpacity: 0.42,

  functionalSites: DEFAULT_FUNCTIONAL_SITES,
  showLabels: true,
  missingIds: ['tel'],

  highlightAngle: 305,
  highlightSpan: 40,
  highlightColor: C.yellow,

  openAngle: 90,
  openSpan: 26,

  duplicateGap: 0.62,

  spin: 0,
  draw: 1,
  opacity: 1,

  shadow: true,
  depth3d: true,
};

/** 状态 → 形态推进量 */
export type PlasmidMorph = {
  /** 0 = 闭环；1 = 完全摊平成线性 */
  open: number;
  /** 0 = 单份；1 = 两份完全分开 */
  duplicate: number;
  /** 高亮强度 */
  highlight: number;
};

export const resolvePlasmidMorph = (state: PlasmidState, progress: number): PlasmidMorph => {
  const p = Math.min(1, Math.max(0, progress));
  switch (state) {
    case 'opened':
      return {open: p, duplicate: 0, highlight: 0};
    case 'duplicated':
      return {open: 0, duplicate: p, highlight: 0};
    case 'highlighted':
      return {open: 0, duplicate: 0, highlight: p};
    case 'missing':
      return {open: 0, duplicate: 0, highlight: 0};
    case 'idle':
    default:
      return {open: 0, duplicate: 0, highlight: 0};
  }
};

/** 环的绘制精度：每 1px 周长多少段 */
export const SEG_PER_PX = 0.42;

export const LIGHT_DX = LIGHT.dx + 2;
export const LIGHT_DY = LIGHT.dy + 3;
