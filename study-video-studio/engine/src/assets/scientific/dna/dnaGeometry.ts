/**
 * BIO-DNA-001 · 程序化几何
 *
 * 数学模型
 * ─────────
 * 把双螺旋看成一条绕轴盘绕的带子，参数 u ∈ [0,1] 沿轴线性分布：
 *
 *   θ(u) = 2π·turns·u + 2π·spin             相位（弧度）
 *   x(u) = R·cos θ(u)                        投影横坐标
 *   z(u) = R·sin θ(u)                        深度（+ 朝观众，用于遮挡）
 *   y(u) = lerp(yTop, yBottom, u)            投影纵坐标
 *
 * 这是一条理想化的正交投影圆柱螺旋，不是原子级模型，但三条性质是对的：
 *   · 两条链相位差 π，所以它们在投影上真正「互绕」而不是各自画波浪；
 *   · 每转一圈沿轴前进一个螺距，且螺距处处相等；
 *   · 深度 z 决定前后，画家算法（按 z 升序绘制）自动给出遮挡关系。
 *
 * 碱基对
 * ───────
 * 第 i 个碱基对落在 uᵢ = (i+0.5)/n，两端分别是 A、B 两条链在同一 u 上的点。
 * 因为两端 y 相同，投影上它必然是一条水平横杆 —— 这正是正交视角下
 * 「垂直于轴的连杆」应有的样子。它的 z 恒为 0：横杆横跨轴心，处在中景层。
 * 绘制顺序因此自然成为「背面链 → 碱基对 → 正面链」。
 *
 * 解旋
 * ─────
 * 用权重 w(u) = 1 − smoothstep(zone−soft, zone+soft, u) 表示「这一小段已经解开」：
 *
 *   x_A = lerp(R·cos θ, −halfGap, w)
 *   z_A = lerp(R·sin θ,  0,       w)
 *
 * w=0 处是原始螺旋，w=1 处被拉到轴心两侧的平行直线上，中间由 smoothstep 过渡。
 * 之所以不用「把相位压平」的写法：那样两条链的相对间距会随 zone 处的相位抖动，
 * 相位正好转过 90° 时两链会重叠。用「拉向固定 halfGap」就能保证间距恒定。
 *
 * 确定性
 * ───────
 * 全部是入参的纯函数。没有随机数、没有 Date、没有内部状态。
 */

import {clamp, lerp, px, rad, smoothstep} from '../../../lib/anim';
import {mix, rgba, shade, tint} from '../../../lib/color';
import {C, LIGHT, LW, OP} from '../../../theme';
import {
  BASEPAIR_INSET,
  CAP_PAD,
  resolveDNAMorph,
  SEGMENTS_PER_TURN,
  type DNASpec,
  type DNAState,
  UNWIND_SOFT,
} from './dnaConfig';

export type HelixPoint = {
  u: number;
  /** 有效相位（已含 spin 与解旋混合后的结果） */
  theta: number;
  x: number;
  y: number;
  z: number;
  /** 深度因子 0（最远）–1（最近） */
  d: number;
  /** 解旋权重 0（仍在螺旋里）–1（已拉直） */
  w: number;
};

export type StrandSegment = {
  kind: 'strand';
  key: string;
  strand: 'A' | 'B';
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  opacity: number;
  color: string;
  z: number;
  depth: number;
};

export type BasePairUnit = {
  kind: 'basepair';
  key: string;
  index: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  opacity: number;
  color: string;
  z: number;
  /** 是否落在高亮区间内 */
  highlighted: boolean;
  /** 是否被解旋/分离削弱（用于外部调试） */
  faded: number;
};

export type GlossUnit = {
  kind: 'gloss';
  key: string;
  d: string;
  width: number;
  opacity: number;
  color: string;
  z: number;
};

export type ShadowUnit = {
  kind: 'shadow';
  key: string;
  d: string;
  width: number;
  opacity: number;
  color: string;
  z: number;
};

export type OverlayUnit = {
  kind: 'overlay';
  key: string;
  d: string;
  width: number;
  opacity: number;
  color: string;
  z: number;
};

export type DNAUnit = StrandSegment | BasePairUnit | GlossUnit | ShadowUnit | OverlayUnit;

export type DNAScene = {
  /** 已按 z 升序排好的主绘制单元 */
  units: DNAUnit[];
  /** 投影层，永远压在所有主单元之下 */
  shadows: ShadowUnit[];
  /** 螺旋半径（px） */
  radius: number;
  /** 实际占用宽度 */
  usedWidth: number;
  /** 实际占用高度 */
  usedHeight: number;
  /** 两条链的采样点，供外部做引线/标注锚点 */
  points: {A: HelixPoint[]; B: HelixPoint[]};
  /** 碱基对中心点（供标注用） */
  basePairAnchors: {index: number; x: number; y: number}[];
};

const TAU = Math.PI * 2;

/** 螺旋半径：以高度为主，宽度只做上限约束（防止撑出画框） */
export const helixRadius = (spec: Pick<DNASpec, 'width' | 'height' | 'radiusHeightRatio'>): number => {
  const byHeight = spec.height * spec.radiusHeightRatio;
  const byWidth = spec.width / 2 - 34; // 34 = 半个线宽 + 投影余量
  return Math.max(24, Math.min(byHeight, byWidth));
};

/**
 * 单条链的采样。
 * @param offset 相位偏移（A 为 0，B 为 phaseOffset）
 * @param side   解旋后落向哪一侧（−1 左 / +1 右）
 */
const sampleStrand = (
  spec: DNASpec,
  radius: number,
  halfGap: number,
  offset: number,
  side: -1 | 1,
): HelixPoint[] => {
  const morph = resolveDNAMorph(spec.state, spec.progress);
  const soft = UNWIND_SOFT;
  // 解旋区终点要略微越过 u=1，否则 progress=1 时轴的末端会残留一小段过渡带里的交叉
  const zone = morph.unwind <= 0 ? 0 : morph.unwind * (1 + soft);

  const yTop = -spec.height / 2 + CAP_PAD;
  const yBottom = spec.height / 2 - CAP_PAD;

  const n = Math.max(
    24,
    Math.round(spec.turns * SEGMENTS_PER_TURN * Math.max(1, Math.min(1.4, spec.basePairCount / 24))),
  );

  const pts: HelixPoint[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const theta = TAU * spec.turns * u + TAU * spec.spin + offset;

    // 解旋权重：u 越小（轴的一端）越先解开
    const w = zone <= 0 ? 0 : 1 - smoothstep(zone - soft, zone + soft, u);

    const hx = radius * Math.cos(theta);
    const hz = radius * Math.sin(theta);

    // 已解开的部分被拉向轴心一侧的平行直线
    const x = lerp(hx, side * halfGap, w);
    const z = lerp(hz, 0, w);

    // 深度因子：解开的部分视为处在最前层，保证清晰可读
    const dRaw = (hz / radius + 1) / 2;
    const d = spec.depth3d ? lerp(1, dRaw, 1 - w) : 0.72;

    pts.push({
      u,
      theta,
      x,
      y: lerp(yTop, yBottom, u),
      z,
      d,
      w,
    });
  }
  return pts;
};

/** 深度的视觉后果：越靠后越淡越细 */
const depthLook = (
  depth3d: boolean,
  depthDrop: number,
  d: number,
): {opacity: number; scale: number} => {
  if (!depth3d) return {opacity: 1, scale: 1};
  const back = 1 - clamp(d);
  return {
    opacity: 1 - depthDrop * back,
    scale: 1 - LIGHT.depthScale * back,
  };
};

export const buildDNA = (spec: DNASpec): DNAScene => {
  const radius = helixRadius(spec);
  const morph = resolveDNAMorph(spec.state, spec.progress);

  // 解旋后两链的间距：基础值 + 分离状态额外拉开
  const halfGap = Math.max(14, radius * 0.3) + morph.separate * spec.separation;

  const A = sampleStrand(spec, radius, halfGap, 0, -1);
  const B = sampleStrand(spec, radius, halfGap, spec.phaseOffset, 1);

  const basePairColor = spec.basePairColor ?? mix(spec.color, C.white, 0.42);
  const shadowColor = shade(spec.color, 0.62);
  const glossColor = tint(spec.color, 0.55);

  const body: DNAUnit[] = [];
  const shadows: ShadowUnit[] = [];
  const overlays: OverlayUnit[] = [];

  const hiFromU = spec.basePairCount > 0 ? spec.highlightFrom / spec.basePairCount : 0;
  const hiToU = spec.basePairCount > 0 ? spec.highlightTo / spec.basePairCount : 0;

  // ── 两条骨架 ────────────────────────────────────────────────
  const strands: {name: 'A' | 'B'; pts: HelixPoint[]}[] = [
    {name: 'A', pts: A},
    {name: 'B', pts: B},
  ];

  for (const {name, pts} of strands) {
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midU = (p0.u + p1.u) / 2;
      if (midU > spec.draw) break;

      const d = (p0.d + p1.d) / 2;
      const look = depthLook(spec.depth3d, spec.depthDrop, d);
      const width = spec.strandWidth * look.scale;
      const path = `M ${px(p0.x)} ${px(p0.y)} L ${px(p1.x)} ${px(p1.y)}`;
      const z = (p0.z + p1.z) / 2;

      body.push({
        kind: 'strand',
        key: `s-${name}-${i}`,
        strand: name,
        d: path,
        x1: p0.x,
        y1: p0.y,
        x2: p1.x,
        y2: p1.y,
        width,
        opacity: look.opacity,
        color: spec.color,
        z,
        depth: d,
      });

      if (spec.shadow) {
        shadows.push({
          kind: 'shadow',
          key: `sh-${name}-${i}`,
          d: `M ${px(p0.x + LIGHT.dx)} ${px(p0.y + LIGHT.dy)} L ${px(p1.x + LIGHT.dx)} ${px(p1.y + LIGHT.dy)}`,
          width,
          opacity: LIGHT.alpha * look.opacity,
          color: shadowColor,
          z,
        });
      }

      // 高光：只给最靠前的那几段，白色细线往左上偏一点
      if (spec.gloss && spec.depth3d && d > 0.86 && width > LW.line) {
        body.push({
          kind: 'gloss',
          key: `g-${name}-${i}`,
          d: `M ${px(p0.x - 2.2)} ${px(p0.y - 2.6)} L ${px(p1.x - 2.2)} ${px(p1.y - 2.6)}`,
          width: Math.max(2, width * 0.22),
          opacity: 0.3 * look.opacity,
          color: glossColor,
          z: z + 0.01,
        });
      }
    }

    // 高亮覆盖层：落在碱基对区间内的骨架段，用强调色加粗压在最上面
    if (morph.highlight > 0.001) {
      let runStart: number | null = null;
      for (let i = 0; i < pts.length; i++) {
        const u = pts[i].u;
        const inHi = u >= hiFromU && u <= hiToU;
        if (inHi && runStart === null) runStart = i;
        if ((!inHi || i === pts.length - 1) && runStart !== null) {
          const end = inHi ? i : i - 1;
          if (end > runStart) {
            let dPath = `M ${px(pts[runStart].x)} ${px(pts[runStart].y)}`;
            const zs: number[] = [];
            for (let k = runStart + 1; k <= end; k++) {
              dPath += ` L ${px(pts[k].x)} ${px(pts[k].y)}`;
              zs.push(pts[k].z);
            }
            const dAvg = pts.slice(runStart, end + 1).reduce((s, p) => s + p.d, 0) / (end - runStart + 1);
            const zAvg = zs.reduce((s, v) => s + v, 0) / Math.max(1, zs.length);
            overlays.push({
              kind: 'overlay',
              key: `hl-${name}-${runStart}`,
              d: dPath,
              width: spec.strandWidth * 1.55,
              opacity: 0.26 * morph.highlight,
              color: spec.highlightColor,
              z: zAvg + 1.5,
            });
            // 覆盖层之上再压一条实线，保证高亮不糊
            overlays.push({
              kind: 'overlay',
              key: `hl2-${name}-${runStart}`,
              d: dPath,
              width: spec.strandWidth * 0.62,
              opacity: 0.55 * morph.highlight,
              color: spec.highlightColor,
              z: zAvg + 1.6,
            });
            void dAvg;
          }
          runStart = null;
        }
      }
    }
  }

  // ── 碱基对 ──────────────────────────────────────────────────
  const anchors: {index: number; x: number; y: number}[] = [];
  const n = spec.basePairCount;

  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0.5 : (i + 0.5) / n;
    if (u > spec.draw) break;

    const theta = TAU * spec.turns * u + TAU * spec.spin;
    const zoneBp = morph.unwind <= 0 ? 0 : morph.unwind * (1 + UNWIND_SOFT);
    const w = zoneBp <= 0 ? 0 : 1 - smoothstep(zoneBp - UNWIND_SOFT, zoneBp + UNWIND_SOFT, u);

    const ax = lerp(radius * Math.cos(theta), -halfGap, w);
    const bx = lerp(radius * Math.cos(theta + spec.phaseOffset), halfGap, w);
    const y = lerp(-spec.height / 2 + CAP_PAD, spec.height / 2 - CAP_PAD, u);

    // 缩进：横杆不顶到骨架线芯
    const dir = Math.sign(bx - ax) || 1;
    const len = Math.abs(bx - ax) - BASEPAIR_INSET * 2;
    if (len <= 2) continue;

    const x1 = ax + dir * BASEPAIR_INSET;
    const x2 = bx - dir * BASEPAIR_INSET;

    const highlighted = i >= spec.highlightFrom && i < spec.highlightTo;
    const hiBoost = morph.highlight * (highlighted ? 1 : 0);

    // 解旋时氢键断开 → 横杆必须淡出，这是科学正确性而不是视觉偏好
    const faded = Math.max(w, morph.separate);
    const opacity = (1 - faded) * (0.82 + 0.18 * hiBoost);

    if (opacity < 0.02) {
      anchors.push({index: i, x: (x1 + x2) / 2, y});
      continue;
    }

    const unit: BasePairUnit = {
      kind: 'basepair',
      key: `bp-${i}`,
      index: i,
      x1,
      y1: y,
      x2,
      y2: y,
      width: spec.basePairWidth * (1 + 0.9 * hiBoost),
      opacity,
      color: hiBoost > 0.01 ? mix(basePairColor, spec.highlightColor, hiBoost) : basePairColor,
      z: 0,
      highlighted,
      faded,
    };
    body.push(unit);

    if (spec.shadow) {
      shadows.push({
        kind: 'shadow',
        key: `sh-bp-${i}`,
        d: `M ${px(x1 + LIGHT.dx)} ${px(y + LIGHT.dy)} L ${px(x2 + LIGHT.dx)} ${px(y + LIGHT.dy)}`,
        width: unit.width,
        opacity: LIGHT.alpha * opacity * 0.8,
        color: shadowColor,
        z: 0,
      });
    }

    anchors.push({index: i, x: (x1 + x2) / 2, y});
  }

  // 稳定排序：同 z 时保持插入顺序（骨架先、碱基对后），避免帧间闪烁
  const units = [...body, ...overlays].sort((a, b) => a.z - b.z);

  return {
    units,
    shadows,
    radius,
    usedWidth: radius * 2 + spec.strandWidth + LIGHT.dx,
    usedHeight: spec.height,
    points: {A, B},
    basePairAnchors: anchors,
  };
};

/** 角度工具转出（供外部调用方复用） */
export {rad};
