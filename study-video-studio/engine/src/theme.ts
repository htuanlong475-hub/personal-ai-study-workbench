/**
 * V11 Bauhaus Science Motion · 统一设计令牌与舞台几何常量
 *
 * 兼容 V4.0 Foundry 组件与 V11 Motion V2 动效引擎：
 *   - 保留 W / H / FPS / GRID / SAFE / V11Color / FONT_* / OP / LIGHT / GLOSS
 *   - 新增 ColorKey / ColorHex / LineWeightKey / STAGE
 *   - 统一 LW 线宽映射，覆盖 Legacy 与 Motion V2 全量键名
 */

export const W = 1920;
export const H = 1080;
export const FPS = 30;

export const GRID = {
  /** 主网格：对象尺寸、位置、旋转支点优先对齐它 */
  major: 120,
  /** 辅助网格：标签、引线、刻度、线宽 */
  minor: 30,
  /** 兼容模数：ch09 系列既有版式 */
  compat: 40,
} as const;

/** 安全区：距边缘 120；底部字幕带从 900 起，主体不得越过。 */
export const SAFE = {
  margin: 120,
  top: 140,
  right: 1800,
  bottom: 900,
} as const;

/** 语义色板（规范 2.2，单一真源） */
export const C = {
  paper: '#F1E9DA',
  paperDim: '#E6DCC9',
  ink: '#111111',
  red: '#E03C31',
  yellow: '#F2B705',
  blue: '#1E4FA3',
  teal: '#138A83',
  purple: '#7851A9',
  white: '#FFFFFF',
} as const;

export type V11Color = (typeof C)[keyof typeof C];
export type ColorKey = keyof typeof C;
export type ColorHex = (typeof C)[ColorKey];

/** 字体：中文几何黑体优先，拉丁标题与数字一套，等宽用于角度/数值 */
export const FONT_CN = '"Noto Sans SC", "Source Han Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif';
export const FONT_EN = '"Helvetica Neue", "Arial", "Noto Sans SC", sans-serif';
export const FONT_MONO = 'Consolas, "Cascadia Mono", "SF Mono", ui-monospace, monospace';

/**
 * 统一线宽档位：同时兼容 V4.0 资产规范键与 Motion V2 动效键。
 */
export const LW = {
  hairline: 1.5,
  hair: 2,
  thin: 3,
  base: 3,
  line: 4,
  mid: 4,
  bold: 6,
  heavy: 8,
  frame: 8,
  slab: 12,
  chain: 14,
} as const;

export type LineWeightKey = keyof typeof LW;

/** 透明度档位 */
export const OP = {
  ghost: 0.12,
  faint: 0.28,
  sub: 0.52,
  body: 0.78,
  full: 1,
} as const;

/**
 * Flat3D 统一光照：光从左上方来，投影往右下偏。
 */
export const LIGHT = {
  dx: 5,
  dy: 7,
  /** 投影透明度 */
  alpha: 0.16,
  /** 背面（远离观众）元素的削弱量 */
  depthDrop: 0.46,
  /** 深度缩放：背面链细多少 */
  depthScale: 0.28,
} as const;

/** 高光弧（白色）的统一参数 */
export const GLOSS = {
  alpha: 0.32,
  width: 3,
} as const;

/**
 * 舞台时序与画布契约（V11 1080p30 @ 120 BPM = 每拍 0.5s）。
 */
export const STAGE = {
  width: 1920,
  height: 1080,
  fps: 30,
  bpm: 120,
  beatSec: 0.5,
} as const;
