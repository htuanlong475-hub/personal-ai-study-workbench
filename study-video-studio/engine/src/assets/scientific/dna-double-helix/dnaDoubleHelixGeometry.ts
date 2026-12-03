import { clamp, lerp, smoothstep, rad } from '../../../lib/anim';
import {
  v3,
  lerp3,
  project,
  pointsToPath,
  type Vec2,
  type Vec3,
} from '../../../lib/geometry';
import {
  DNA_CONFIG,
  type DnaDoubleHelixState,
} from './dnaDoubleHelixConfig';

export type HelixSegment = {
  id: string;
  strand: 'A' | 'B';
  layer: 'back' | 'front';
  d: string;
  avgDepth: number;
};

export type BasePairRung = {
  id: string;
  index: number;
  pairType: 'AT' | 'GC';
  split: boolean;
  leftPath: string;
  rightPath: string;
  bondMidpoint: Vec2 | null;
  avgDepth: number;
};

export type TerminusMarker = {
  id: string;
  strand: 'A' | 'B';
  end: '5p' | '3p';
  x: number;
  y: number;
  layer: 'back' | 'front';
};

export type UnwindForkMarker = {
  x: number;
  y: number;
  radius: number;
  visible: boolean;
};

export type DnaGeometryInput = {
  width: number;
  height: number;
  state: DnaDoubleHelixState;
  progress: number;
  draw: number;
  spin: number;
  turns: number;
  pairsPerTurn: number;
};

export type DnaGeometryOutput = {
  viewBox: string;
  backSegments: HelixSegment[];
  rungs: BasePairRung[];
  frontSegments: HelixSegment[];
  backTermini: TerminusMarker[];
  frontTermini: TerminusMarker[];
  forkMarker: UnwindForkMarker;
};

type EvalContext = {
  cx: number;
  cy: number;
  xStart: number;
  axisLen: number;
  radius: number;
  turns: number;
  spinRad: number;
  grooveRad: number;
  state: DnaDoubleHelixState;
  progress: number;
  forkU: number;
  unwindSpread: number;
  separateShift: number;
};

function sampleStrand3D(
  u: number,
  strand: 'A' | 'B',
  ctx: EvalContext
): Vec3 {
  const x = ctx.xStart + u * ctx.axisLen;
  const baseTheta = u * ctx.turns * Math.PI * 2 + ctx.spinRad;
  const theta = strand === 'A' ? baseTheta : baseTheta + ctx.grooveRad;

  const baseY = Math.sin(theta) * ctx.radius;
  const baseZ = Math.cos(theta) * ctx.radius;

  if (ctx.state === 'unwinding' && ctx.progress > 0 && u > ctx.forkU) {
    const k = smoothstep(ctx.forkU, 1, u);
    const amp = lerp(1, DNA_CONFIG.UNWIND_RESIDUAL_WAVE_RATIO, k);
    const dir = strand === 'A' ? -1 : 1;
    const y = ctx.cy + baseY * amp + dir * ctx.unwindSpread * k;
    const z = lerp(baseZ, dir * 0.001 * ctx.radius, k);
    return v3(x, y, z);
  }

  if (ctx.state === 'separating' && ctx.progress > 0) {
    const dir = strand === 'A' ? -1 : 1;
    const y = ctx.cy + baseY + dir * ctx.separateShift;
    return v3(x, y, baseZ);
  }

  return v3(x, ctx.cy + baseY, baseZ);
}

/**
 * 按 z=0 深度翻转点切段，确保单条 <path> 绝不跨越正背面翻转点且相邻段共享精确过零端点。
 */
function splitStrandByDepth(
  points3D: Vec3[],
  strand: 'A' | 'B',
  radius: number
): HelixSegment[] {
  if (points3D.length < 2) return [];

  const segments: HelixSegment[] = [];
  let currentPts: Vec3[] = [points3D[0]];
  let currentLayer: 'back' | 'front' = points3D[0].z < 0 ? 'back' : 'front';
  let segIndex = 0;

  const flushSegment = (pts: Vec3[], layer: 'back' | 'front') => {
    if (pts.length < 2) return;
    const projected = pts.map((p) => project(p));
    const sumZ = pts.reduce((acc, p) => acc + p.z, 0);
    const avgDepth = clamp(sumZ / (pts.length * Math.max(1, radius)), -1, 1);
    segments.push({
      id: `strand-${strand}-${layer}-${segIndex}`,
      strand,
      layer,
      d: pointsToPath(projected, false),
      avgDepth,
    });
    segIndex += 1;
  };

  for (let i = 1; i < points3D.length; i += 1) {
    const prev = points3D[i - 1];
    const curr = points3D[i];
    const prevBack = prev.z < 0;
    const currBack = curr.z < 0;

    if (prevBack !== currBack) {
      const denom = curr.z - prev.z;
      const tCross = denom === 0 ? 0.5 : (0 - prev.z) / denom;
      const crossPt = lerp3(prev, curr, clamp(tCross, 0, 1));
      const exactZero = v3(crossPt.x, crossPt.y, 0);

      currentPts.push(exactZero);
      flushSegment(currentPts, currentLayer);

      currentLayer = currBack ? 'back' : 'front';
      currentPts = [exactZero, curr];
    } else {
      currentPts.push(curr);
    }
  }

  flushSegment(currentPts, currentLayer);
  return segments;
}

export function computeDnaDoubleHelixGeometry(
  input: DnaGeometryInput
): DnaGeometryOutput {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const minDim = Math.min(width, height);
  const safeProgress = clamp(input.progress, 0, 1);
  const safeDraw = clamp(input.draw, 0, 1);
  const safeTurns = Math.max(0.5, input.turns);
  const safePairsPerTurn = Math.max(2, input.pairsPerTurn);

  const axisLen = width * DNA_CONFIG.AXIS_SPAN_RATIO;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const xStart = cx - axisLen * 0.5;
  const radius = minDim * DNA_CONFIG.HELIX_RADIUS_RATIO;

  const forkU = 1 - safeProgress * DNA_CONFIG.UNWIND_MAX_REACH;
  const ctx: EvalContext = {
    cx,
    cy,
    xStart,
    axisLen,
    radius,
    turns: safeTurns,
    spinRad: input.spin * Math.PI * 2,
    grooveRad: rad(DNA_CONFIG.MINOR_GROOVE_DEG),
    state: input.state,
    progress: safeProgress,
    forkU,
    unwindSpread: minDim * DNA_CONFIG.UNWIND_SPREAD_RATIO,
    separateShift: minDim * DNA_CONFIG.SEPARATE_SHIFT_RATIO * safeProgress,
  };

  const viewBox = `0 0 ${width} ${height}`;

  if (safeDraw <= 0) {
    return {
      viewBox,
      backSegments: [],
      rungs: [],
      frontSegments: [],
      backTermini: [],
      frontTermini: [],
      forkMarker: { x: cx, y: cy, radius: 0, visible: false },
    };
  }

  const totalSteps = Math.max(
    12,
    Math.ceil(safeTurns * DNA_CONFIG.SAMPLES_PER_TURN * safeDraw)
  );
  const ptsA: Vec3[] = [];
  const ptsB: Vec3[] = [];

  for (let i = 0; i <= totalSteps; i += 1) {
    const u = (i / totalSteps) * safeDraw;
    ptsA.push(sampleStrand3D(u, 'A', ctx));
    ptsB.push(sampleStrand3D(u, 'B', ctx));
  }

  const segsA = splitStrandByDepth(ptsA, 'A', radius);
  const segsB = splitStrandByDepth(ptsB, 'B', radius);
  const allSegs = [...segsA, ...segsB];

  const backSegments = allSegs
    .filter((s) => s.layer === 'back')
    .sort((a, b) => a.avgDepth - b.avgDepth);
  const frontSegments = allSegs
    .filter((s) => s.layer === 'front')
    .sort((a, b) => a.avgDepth - b.avgDepth);

  // 互补碱基对横档
  const totalPairs = Math.max(2, Math.round(safeTurns * safePairsPerTurn));
  const rungs: BasePairRung[] = [];
  const maxSplitTooth = radius * DNA_CONFIG.MAX_SPLIT_TOOTH_RATIO;

  for (let i = 0; i < totalPairs; i += 1) {
    const u = (i + 0.5) / totalPairs;
    if (u > safeDraw) continue;

    const pA3 = sampleStrand3D(u, 'A', ctx);
    const pB3 = sampleStrand3D(u, 'B', ctx);
    const pA = project(pA3);
    const pB = project(pB3);

    let splitFactor = 0;
    if (ctx.state === 'unwinding' && safeProgress > 0 && u > forkU) {
      splitFactor = smoothstep(forkU, Math.min(1, forkU + 0.14), u);
    } else if (ctx.state === 'separating' && safeProgress > 0) {
      splitFactor = smoothstep(0.05, 0.35, safeProgress);
    }

    const dx = pB.x - pA.x;
    const dy = pB.y - pA.y;
    const dist = Math.hypot(dx, dy);
    const ux = dist > 0.0001 ? dx / dist : 0;
    const uy = dist > 0.0001 ? dy / dist : 1;

    const isSplit = splitFactor > 0.05;
    let leftEnd: Vec2;
    let rightEnd: Vec2;
    let bondMidpoint: Vec2 | null = null;

    if (!isSplit) {
      const mid: Vec2 = { x: (pA.x + pB.x) * 0.5, y: (pA.y + pB.y) * 0.5 };
      leftEnd = mid;
      rightEnd = mid;
      bondMidpoint = mid;
    } else {
      const halfSpan = dist * 0.5;
      const intactLen = halfSpan * 0.92;
      const separatedLen = Math.min(halfSpan * 0.72, maxSplitTooth);
      const toothLen = lerp(intactLen, separatedLen, splitFactor);
      leftEnd = { x: pA.x + ux * toothLen, y: pA.y + uy * toothLen };
      rightEnd = { x: pB.x - ux * toothLen, y: pB.y - uy * toothLen };
    }

    const avgDepth = clamp((pA3.z + pB3.z) / (2 * Math.max(1, radius)), -1, 1);

    rungs.push({
      id: `rung-${i}`,
      index: i,
      pairType: i % 2 === 0 ? 'AT' : 'GC',
      split: isSplit,
      leftPath: pointsToPath([pA, leftEnd], false),
      rightPath: pointsToPath([pB, rightEnd], false),
      bondMidpoint,
      avgDepth,
    });
  }

  // 反向平行 5'/3' 末端标记
  const aStart = ptsA[0];
  const aEnd = ptsA[ptsA.length - 1];
  const bStart = ptsB[0];
  const bEnd = ptsB[ptsB.length - 1];

  const allTermini: TerminusMarker[] = [
    {
      id: 'term-A-5p',
      strand: 'A',
      end: '5p',
      x: aStart.x,
      y: aStart.y,
      layer: aStart.z < 0 ? 'back' : 'front',
    },
    {
      id: 'term-A-3p',
      strand: 'A',
      end: '3p',
      x: aEnd.x,
      y: aEnd.y,
      layer: aEnd.z < 0 ? 'back' : 'front',
    },
    {
      id: 'term-B-3p',
      strand: 'B',
      end: '3p',
      x: bStart.x,
      y: bStart.y,
      layer: bStart.z < 0 ? 'back' : 'front',
    },
    {
      id: 'term-B-5p',
      strand: 'B',
      end: '5p',
      x: bEnd.x,
      y: bEnd.y,
      layer: bEnd.z < 0 ? 'back' : 'front',
    },
  ];

  const backTermini = allTermini.filter((t) => t.layer === 'back');
  const frontTermini = allTermini.filter((t) => t.layer === 'front');

  const forkVisible =
    ctx.state === 'unwinding' && safeProgress > 0.02 && forkU <= safeDraw;
  const forkA = sampleStrand3D(clamp(forkU, 0, safeDraw), 'A', ctx);
  const forkB = sampleStrand3D(clamp(forkU, 0, safeDraw), 'B', ctx);
  const forkMarker: UnwindForkMarker = {
    x: (forkA.x + forkB.x) * 0.5,
    y: (forkA.y + forkB.y) * 0.5,
    radius: DNA_CONFIG.BASE_STROKE_WIDTH * DNA_CONFIG.FORK_MARKER_RADIUS_MULTIPLIER,
    visible: forkVisible,
  };

  return {
    viewBox,
    backSegments,
    rungs,
    frontSegments,
    backTermini,
    frontTermini,
    forkMarker,
  };
}
