import type { CSSProperties } from 'react';
import type { Vec2, Vec3 } from '../../../../lib/geometry';

export type StrandId = 'A' | 'B';
export type BaseLetter = 'A' | 'T' | 'G' | 'C';
export type BasePairKind = 'AT' | 'GC';

export type BaseColorMap = Record<BaseLetter, string>;

/** 高亮状态：可以只高亮若干碱基对、或只高亮某条链。 */
export interface DNAHighlightState {
  /** 碱基对索引列表（0 起） */
  pairs?: number[];
  /** 高亮的链；'both' 表示两条都高亮 */
  strand?: StrandId | 'both';
  /** 高亮强度 0..1，默认 1 */
  strength?: number;
}

/**
 * 结构动画状态：纯数据，不含 React / Remotion 依赖。
 * 由 animations/biology 下的 hook 根据帧号计算，也可以手工传入做定帧渲染。
 */
export interface DNAAnimationState {
  /** 0..1，沿螺旋轴向逐渐绘制 */
  draw: number;
  /** 绕轴旋转的弧度偏移 */
  phase: number;
  /** 0..1，解螺旋（螺旋 → 平行双链梯子） */
  unfold: number;
  /** 0..1，两条链径向分离 */
  separate: number;
  /** 0..1，碱基对逐渐显现 */
  revealBasePairs: number;
  highlight?: DNAHighlightState | null;
}

/**
 * 展开后的可绘制图元。z 用于 painter's algorithm 排序（越大越靠近观察者）。
 * 骨架按段拆分，才能在螺旋前后交叉处得到正确遮挡。
 */
export type DNADrawable =
  | {
      kind: 'backbone';
      id: string;
      strand: StrandId;
      bpIndex: number;
      z: number;
      depth: number;
      points: Vec3[];
    }
  | {
      kind: 'nucleotide';
      id: string;
      strand: StrandId;
      bpIndex: number;
      z: number;
      depth: number;
      position: Vec3;
    }
  | {
      kind: 'base';
      id: string;
      strand: StrandId;
      bpIndex: number;
      letter: BaseLetter;
      z: number;
      depth: number;
      points: Vec2[];
      innerEdge?: [Vec2, Vec2];
    }
  | {
      kind: 'bond';
      id: string;
      bpIndex: number;
      kindLetter: BasePairKind;
      z: number;
      depth: number;
      segments: [Vec2, Vec2][];
    };

export const IDENTITY_DNA_ANIMATION: DNAAnimationState = {
  draw: 1,
  phase: 0,
  unfold: 0,
  separate: 0,
  revealBasePairs: 1,
  highlight: null,
};

export interface DNAGeometryOptions {
  turns: number;
  basePairCount: number;
  radius: number;
  /** 螺距 / 直径。B-DNA 真实值约 1.7 */
  pitchRatio: number;
  /** 起始相位（弧度） */
  phase: number;
  /** 两条链的相位差（弧度），B-DNA 用 π */
  strandAngle: number;
  /** 碱基环平面的展示倾角（弧度）；真实 B-DNA 接近 0，插图习惯略微抬起以便看见碱基形状 */
  basePairTilt: number;
  /** 每两个碱基之间的骨架采样段数，越大越平滑 */
  samplesPerSegment: number;
  unfold: number;
  separate: number;
  /** separate=1 时半径放大的比例 */
  separateGain: number;
  /** A 链碱基序列；B 链自动取互补 */
  sequence: BaseLetter[];
}

export interface DNANode {
  index: number;
  /** 0..1 轴向归一化位置 */
  t: number;
  theta: number;
  pos: Vec3;
}

export interface DNAPairGeometry {
  index: number;
  t: number;
  kind: BasePairKind;
  letters: [BaseLetter, BaseLetter];
  a: DNANode;
  b: DNANode;
  /** 环平面基向量：u 从 B 指向 A，w 为环宽方向（已含倾角） */
  u: Vec3;
  w: Vec3;
  /** 单个重复单元长度（A 至 B 距离） */
  span: number;
}

export interface DNAGeometry {
  /** 逻辑高度 */
  height: number;
  /** 逻辑宽度（螺旋直径） */
  width: number;
  nodesA: DNANode[];
  nodesB: DNANode[];
  pairs: DNAPairGeometry[];
  /** 不含描边宽度的内容包围盒 */
  contentBounds: { width: number; height: number };
}

export interface BaseShape {
  /** 局部坐标：a 沿碱基对轴向（0 = 糖苷键一侧），b 沿环宽 */
  outline: Vec2[];
  /** 嘌呤并环内部的共用边 */
  innerEdge?: [Vec2, Vec2];
  /** 向外伸出的方向符号 */
  extendsTo: 1 | -1;
}

export interface DNAHelixProps {
  /** 组件在画面中占据的宽度 */
  width?: number;
  /** 组件在画面中占据的高度 */
  height?: number;
  /** 螺旋圈数 */
  turns?: number;
  /** 碱基对数量 */
  basePairCount?: number;
  /** 螺旋半径（逻辑单位） */
  radius?: number;
  /** 螺距 / 直径，默认 1.7（B-DNA） */
  pitchRatio?: number;
  /** 起始相位（度） */
  phase?: number;
  /** 整体绕轴旋转（度），与动画 phase 叠加 */
  rotation?: number;
  /** 整体透明度 */
  opacity?: number;
  showBackbone?: boolean;
  showBasePairs?: boolean;
  showHydrogenBonds?: boolean;
  /** 是否在骨架节点上绘制糖-磷酸单元 */
  showNucleotides?: boolean;
  /** 碱基环展示倾角（度） */
  basePairTilt?: number;
  /** 骨架管半径（逻辑单位），默认按半径推导 */
  strandThickness?: number;
  /** A 链序列，如 "ATGCGT..."；缺省使用内置模式 */
  sequence?: string;
  /** 两条链的颜色 */
  strandColors?: [string, string];
  /** 四种碱基的颜色 */
  baseColors?: BaseColorMap;
  animation?: Partial<DNAAnimationState>;
  /** 便捷高亮入口，等价于 animation.highlight */
  highlight?: DNAHighlightState;
  id?: string;
  className?: string;
  style?: CSSProperties;
  /** 为 null 时背景透明 */
  background?: string | null;
}
