import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import {
  MEMBRANE_SEGMENT_CONFIG,
  type MembraneSegmentState,
} from './membraneSegmentConfig';

export type BilayerHeadPoint = {
  index: number;
  t: number;
  cx: number;
  cy: number;
  nx: number;
  ny: number;
  outerX: number;
  outerY: number;
  innerX: number;
  innerY: number;
  tailOuterEnd1: { x: number; y: number };
  tailOuterEnd2: { x: number; y: number };
  tailInnerEnd1: { x: number; y: number };
  tailInnerEnd2: { x: number; y: number };
  hasGlycan: boolean;
};

export type MembraneSegmentGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  xStart: number;
  xEnd: number;
  headR: number;
  bilayerHalf: number;
  heads: BilayerHeadPoint[];
  ribbonPaths: string[];
  outerStrokePaths: string[];
  innerStrokePaths: string[];
  gapCenterX: number;
  gapWidth: number;
};

function evaluateMidline(
  t: number,
  x0: number,
  x1: number,
  cy: number,
  state: MembraneSegmentState,
  morphK: number
): { x: number; y: number } {
  const x = lerp(x0, x1, t);
  let y = cy;
  if (state === 'curved') {
    y = cy - Math.sin(t * Math.PI) * MEMBRANE_SEGMENT_CONFIG.CURVE_HEIGHT * morphK;
  } else if (state === 'invaginating') {
    const u = (t - 0.5) / 0.24;
    if (Math.abs(u) < 1) {
      const bell = 0.5 * (1 + Math.cos(u * Math.PI));
      y = cy + bell * MEMBRANE_SEGMENT_CONFIG.INVAGINATION_DEPTH * morphK;
    }
  }
  return { x, y };
}

function buildPolyline(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  return [
    `M ${px(pts[0].x)} ${px(pts[0].y)}`,
    ...pts.slice(1).map((pt) => `L ${px(pt.x)} ${px(pt.y)}`),
  ].join(' ');
}

function buildClosedRibbon(
  outerPts: Array<{ x: number; y: number }>,
  innerPts: Array<{ x: number; y: number }>
): string {
  if (outerPts.length === 0 || innerPts.length === 0) return '';
  const fwd = outerPts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.x)} ${px(pt.y)}`).join(' ');
  const bwd = [...innerPts]
    .reverse()
    .map((pt) => `L ${px(pt.x)} ${px(pt.y)}`)
    .join(' ');
  return `${fwd} ${bwd} Z`;
}

export function computeMembraneSegmentGeometry(input: {
  width: number;
  height: number;
  state: MembraneSegmentState;
  progress: number;
  beadCount: number;
  gapWidth: number;
}): MembraneSegmentGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const p = clamp(input.progress, 0, 1);
  const morphK = lerp(0.32, 1, easeInOutQuad(p));

  const cx = width * 0.5;
  const cy = height * 0.5 - (input.state === 'invaginating' ? 56 * morphK : 0);
  const span = width * MEMBRANE_SEGMENT_CONFIG.SPAN_RATIO;
  const xStart = cx - span * 0.5;
  const xEnd = cx + span * 0.5;
  const count = clamp(Math.round(input.beadCount), 8, 40);
  const bilayerHalf = MEMBRANE_SEGMENT_CONFIG.BILAYER_HALF;
  const headR = MEMBRANE_SEGMENT_CONFIG.HEAD_RADIUS;

  const activeGapW =
    input.state === 'pore-gap' ? lerp(input.gapWidth * 0.48, input.gapWidth, easeInOutQuad(p)) : 0;

  const heads: BilayerHeadPoint[] = [];
  const leftOuter: Array<{ x: number; y: number }> = [];
  const leftInner: Array<{ x: number; y: number }> = [];
  const rightOuter: Array<{ x: number; y: number }> = [];
  const rightInner: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < count; i += 1) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const pt = evaluateMidline(t, xStart, xEnd, cy, input.state, morphK);
    const eps = 0.004;
    const pPrev = evaluateMidline(Math.max(0, t - eps), xStart, xEnd, cy, input.state, morphK);
    const pNext = evaluateMidline(Math.min(1, t + eps), xStart, xEnd, cy, input.state, morphK);
    const tx = pNext.x - pPrev.x;
    const ty = pNext.y - pPrev.y;
    const tLen = Math.hypot(tx, ty) || 1;
    const ux = tx / tLen;
    const uy = ty / tLen;
    // 法向指向下方（外质面/腔面）
    const nx = -uy;
    const ny = ux;

    const outerX = pt.x - nx * bilayerHalf;
    const outerY = pt.y - ny * bilayerHalf;
    const innerX = pt.x + nx * bilayerHalf;
    const innerY = pt.y + ny * bilayerHalf;

    if (activeGapW > 0 && Math.abs(pt.x - cx) < activeGapW * 0.5) {
      continue;
    }

    const tailLen = bilayerHalf - headR - 4;
    const sep = 6.5;

    const item: BilayerHeadPoint = {
      index: i,
      t,
      cx: pt.x,
      cy: pt.y,
      nx,
      ny,
      outerX,
      outerY,
      innerX,
      innerY,
      tailOuterEnd1: {
        x: outerX + ux * -sep + nx * (headR + tailLen),
        y: outerY + uy * -sep + ny * (headR + tailLen),
      },
      tailOuterEnd2: {
        x: outerX + ux * sep + nx * (headR + tailLen),
        y: outerY + uy * sep + ny * (headR + tailLen),
      },
      tailInnerEnd1: {
        x: innerX + ux * -sep - nx * (headR + tailLen),
        y: innerY + uy * -sep - ny * (headR + tailLen),
      },
      tailInnerEnd2: {
        x: innerX + ux * sep - nx * (headR + tailLen),
        y: innerY + uy * sep - ny * (headR + tailLen),
      },
      hasGlycan: i % 3 === 1,
    };
    heads.push(item);

    if (activeGapW > 0 && pt.x > cx) {
      rightOuter.push({ x: outerX, y: outerY });
      rightInner.push({ x: innerX, y: innerY });
    } else {
      leftOuter.push({ x: outerX, y: outerY });
      leftInner.push({ x: innerX, y: innerY });
    }
  }

  const ribbonPaths: string[] = [];
  const outerStrokePaths: string[] = [];
  const innerStrokePaths: string[] = [];

  if (leftOuter.length > 1) {
    ribbonPaths.push(buildClosedRibbon(leftOuter, leftInner));
    outerStrokePaths.push(buildPolyline(leftOuter));
    innerStrokePaths.push(buildPolyline(leftInner));
  }
  if (rightOuter.length > 1) {
    ribbonPaths.push(buildClosedRibbon(rightOuter, rightInner));
    outerStrokePaths.push(buildPolyline(rightOuter));
    innerStrokePaths.push(buildPolyline(rightInner));
  }

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    xStart,
    xEnd,
    headR,
    bilayerHalf,
    heads,
    ribbonPaths,
    outerStrokePaths,
    innerStrokePaths,
    gapCenterX: cx,
    gapWidth: activeGapW,
  };
}
