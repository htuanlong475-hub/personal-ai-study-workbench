/**
 * BIO-DNA-001 · DNA 双螺旋的参数定义
 *
 * 设计约束（来自工程铁律 + 素材规范）：
 *   1. 组件「收进度、不收时间」—— 内部绝不调用 useCurrentFrame。
 *      时间怎么走由外层场景决定，组件只认 0–1 的进度值。
 *   2. state 是「语义目标」，progress 是「推进到什么程度」。
 *      两者分离，才能既有一眼可读的状态名，又有可以从任意帧独立渲染的确定性。
 *   3. 所有可视化参数都有默认值且可从外部覆盖，不写死在绘制代码里。
 */

import {C, LIGHT} from '../../../theme';

export type DNAState = 'idle' | 'highlighted' | 'rotating' | 'unwinding' | 'separating';

export const DNA_ASSET_ID = 'BIO-DNA-001';
export const DNA_ASSET_NAME = 'DNA_DoubleHelix';

export type DNASpec = {
  /** 显示框宽度（px）。螺旋实际绘制宽度受它约束 */
  width: number;
  /** 显示框高度（px）。螺距由它和 turns 共同决定 */
  height: number;
  /** 螺旋圈数 */
  turns: number;
  /** 碱基对数量（沿轴均匀分布） */
  basePairCount: number;
  /** 螺旋半径 / 高度。默认 0.14 → 2.5 圈时螺距∶直径 ≈ 1.34 */
  radiusHeightRatio: number;
  /** 两条骨架的相位差（弧度）。π = 教科书式半圈对置 */
  phaseOffset: number;
  /** 骨架线宽 */
  strandWidth: number;
  /** 碱基对线宽 */
  basePairWidth: number;
  /** 主体色（两条骨架） */
  color: string;
  /** 碱基对颜色；不传则由主色派生 */
  basePairColor?: string;
  /** 高亮色 */
  highlightColor: string;
  /** 是否启用立体层（背面变淡变细 + 投影 + 高光） */
  depth3d: boolean;
  /** 深度削弱系数 0–1，越大背面越虚 */
  depthDrop: number;
  /** 语义状态 */
  state: DNAState;
  /** 状态推进度 0–1 */
  progress: number;
  /** 绕轴自转相位，单位「圈」。0.5 = 转半圈 */
  spin: number;
  /** 绘制出现进度 0–1：沿轴生长 */
  draw: number;
  /** 高亮区间：碱基对索引 [from, to)，左闭右开 */
  highlightFrom: number;
  /** 高亮区间结束（不含） */
  highlightTo: number;
  /** 整体不透明度 */
  opacity: number;
  /** 分离状态下的最大侧移（px） */
  separation: number;
  /** 是否绘制投影层 */
  shadow: boolean;
  /** 是否绘制高光弧 */
  gloss: boolean;
};

export const DNA_DEFAULTS: DNASpec = {
  width: 600,
  height: 720,
  turns: 2.5,
  basePairCount: 24,
  radiusHeightRatio: 0.155,
  phaseOffset: Math.PI,
  strandWidth: 10.5,
  basePairWidth: 5,
  color: C.blue,
  basePairColor: undefined,
  highlightColor: C.yellow,
  depth3d: true,
  depthDrop: 0.48,
  state: 'idle',
  progress: 1,
  spin: 0,
  draw: 1,
  highlightFrom: 6,
  highlightTo: 12,
  opacity: 1,
  separation: 96,
  shadow: true,
  gloss: true,
};

/** 状态 → 形态推进量。progress 在这里被翻译成「解旋多少 / 分开多少 / 高亮多强」。 */
export type DNAMorph = {
  /** 0 = 完整螺旋；1 = 完全拉直 */
  unwind: number;
  /** 0 = 两链贴合；1 = 完全分开 */
  separate: number;
  /** 0 = 无高亮；1 = 满强度 */
  highlight: number;
};

export const resolveDNAMorph = (state: DNAState, progress: number): DNAMorph => {
  const p = Math.min(1, Math.max(0, progress));
  switch (state) {
    case 'unwinding':
      return {unwind: p, separate: 0, highlight: 0};
    case 'separating':
      // 先解旋，后分开 —— 顺序不能反：氢键没断就分不开。
      return {
        unwind: Math.min(1, p / 0.55),
        separate: Math.max(0, (p - 0.4) / 0.6),
        highlight: 0,
      };
    case 'highlighted':
      return {unwind: 0, separate: 0, highlight: p};
    case 'rotating':
    case 'idle':
    default:
      return {unwind: 0, separate: 0, highlight: 0};
  }
};

/**
 * 解旋区软边界宽度（以 u 为单位）。
 * 0 会让链在解旋区边界折出一个硬角，必须留一条过渡带。
 */
export const UNWIND_SOFT = 0.15;

/**
 * 碱基对在水平方向上的缩进（px）。
 * 不缩进的话，横杆会正好顶到骨架线芯，糊成一片。
 */
export const BASEPAIR_INSET = 2;

/** 骨架离散精度：每圈多少段。段数决定背面渐变的平滑度与绘制单元数量。 */
export const SEGMENTS_PER_TURN = 42;

/** 骨架端点留白：避免端点贴住显示框边缘 */
export const CAP_PAD = 20;
