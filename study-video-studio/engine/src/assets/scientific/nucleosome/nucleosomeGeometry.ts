import type { NucleosomeMorph } from "./NucleosomeConfig";
import { clampUnit } from "./NucleosomeConfig";

export type NucleosomePoint = { x: number; y: number; depth: number };
export type NucleosomeRung = {
  x1: number; y1: number; x2: number; y2: number; depth: number;
  bonds: Array<{ x: number; y: number }>;
};
export type NucleosomeGeometry = {
  centerX: number; centerY: number; coreRx: number; coreRy: number;
  coreLobes: Array<{ cx: number; cy: number; rx: number; ry: number; angle: number; depth: number }>;
  /** DNA 链按「背面 / 正面」拆成多段路径：前后穿越处必须断开，
   *  否则会被连成一条横穿核心的直线。 */
  backStrandsA: string[];
  backStrandsB: string[];
  frontStrandsA: string[];
  frontStrandsB: string[];
  /** 链的两个端点，供调用方画端帽（解旋时尤其需要） */
  endpointsA: NucleosomePoint[];
  endpointsB: NucleosomePoint[];
  rungs: NucleosomeRung[];
};

const pointsToPath = (points: NucleosomePoint[]): string =>
  points.map((point, index) =>
    `${index === 0 ? "M" : "L"} ${point.x.toFixed(3)} ${point.y.toFixed(3)}`
  ).join(" ");

function strandPoint(
  angle: number, strandOffset: number, centerX: number, centerY: number,
  wrapRx: number, wrapRy: number, separation: number, phaseRadians: number,
): NucleosomePoint {
  const phasedAngle = angle + phaseRadians;
  const strandShift = strandOffset < 0 ? -separation / 2 : separation / 2;
  const radialOffset = strandOffset / 2 + strandShift;
  return {
    x: centerX + Math.cos(phasedAngle) * (wrapRx + radialOffset),
    y: centerY + Math.sin(phasedAngle) * (wrapRy + radialOffset * 0.45),
    depth: Math.sin(phasedAngle),
  };
}

/**
 * 把一条链的采样点按「正面 / 背面」切成连续段。
 *
 * 关键是切段依据 depth 的正负翻转，翻转处保留一个共用边界点让两段视觉上接住，
 * 但绝不把跨越翻转的两点连进同一条 path —— 那会得到一条穿过组蛋白核心的弦。
 */
function splitByDepth(points: NucleosomePoint[]): {front: string[]; back: string[]} {
  const front: string[] = [];
  const back: string[] = [];
  let current: NucleosomePoint[] = [];
  let currentSign = 0;

  const flush = () => {
    if (current.length > 1) {
      (currentSign >= 0 ? front : back).push(pointsToPath(current));
    }
    current = [];
  };

  for (const point of points) {
    const sign = point.depth >= 0 ? 1 : -1;
    if (currentSign !== 0 && sign !== currentSign) {
      const boundary = current[current.length - 1];
      flush();
      current = boundary ? [boundary] : [];
    }
    currentSign = sign;
    current.push(point);
  }
  flush();
  return {front, back};
}

export function buildNucleosomeGeometry(args: {
  width: number; height: number; basePairCount: number; morph: NucleosomeMorph;
}): NucleosomeGeometry {
  const { width, height, basePairCount, morph } = args;
  const centerX = width / 2;
  const centerY = height / 2;
  const coreRx = Math.min(width, height) * 0.205;
  const coreRy = coreRx * 0.82;
  const wrapRx = coreRx * 1.42 * morph.radiusScale;
  const wrapRy = coreRy * 1.52 * morph.radiusScale;
  const sampleCount = Math.max(80, basePairCount * 5);
  const visibleCount = Math.max(2, Math.floor(sampleCount * clampUnit(morph.reveal)));
  const totalAngle = Math.PI * 2 * morph.turns;
  const pointsA: NucleosomePoint[] = [];
  const pointsB: NucleosomePoint[] = [];

  for (let sampleIndex = 0; sampleIndex <= visibleCount; sampleIndex += 1) {
    const angle = sampleIndex / sampleCount * totalAngle;
    pointsA.push(strandPoint(angle, -7, centerX, centerY, wrapRx, wrapRy, morph.strandSeparation, morph.phaseRadians));
    pointsB.push(strandPoint(angle, 7, centerX, centerY, wrapRx, wrapRy, morph.strandSeparation, morph.phaseRadians));
  }

  const strandsA = splitByDepth(pointsA);
  const strandsB = splitByDepth(pointsB);

  const rungs: NucleosomeRung[] = [];
  const rungCount = Math.floor(basePairCount * clampUnit(morph.reveal));
  for (let rungIndex = 0; rungIndex < rungCount; rungIndex += 1) {
    const angle = rungIndex / Math.max(1, basePairCount - 1) * totalAngle;
    const strandA = strandPoint(angle, -7, centerX, centerY, wrapRx, wrapRy, morph.strandSeparation, morph.phaseRadians);
    const strandB = strandPoint(angle, 7, centerX, centerY, wrapRx, wrapRy, morph.strandSeparation, morph.phaseRadians);
    // 氢键数按「每第三对取三根」交替，只作示意；真实配对由序列决定，属第三层动效。
    const bondCount = rungIndex % 3 === 0 ? 3 : 2;
    const bonds = Array.from({ length: bondCount }, (_, bondIndex) => {
      const fraction = (bondIndex + 1) / (bondCount + 1);
      return {
        x: strandA.x + (strandB.x - strandA.x) * fraction,
        y: strandA.y + (strandB.y - strandA.y) * fraction,
      };
    });
    rungs.push({
      x1: strandA.x, y1: strandA.y, x2: strandB.x, y2: strandB.y,
      depth: (strandA.depth + strandB.depth) / 2, bonds,
    });
  }

  const coreLobes = Array.from({ length: 8 }, (_, lobeIndex) => {
    const angle = lobeIndex / 8 * Math.PI * 2 - Math.PI / 8;
    return {
      cx: centerX + Math.cos(angle) * coreRx * 0.52,
      cy: centerY + Math.sin(angle) * coreRy * 0.52,
      rx: coreRx * 0.43, ry: coreRy * 0.46,
      angle: angle * 180 / Math.PI, depth: Math.sin(angle),
    };
  }).sort((first, second) => first.depth - second.depth);

  return {
    centerX, centerY, coreRx, coreRy, coreLobes,
    backStrandsA: strandsA.back, backStrandsB: strandsB.back,
    frontStrandsA: strandsA.front, frontStrandsB: strandsB.front,
    endpointsA: [pointsA[0], pointsA[pointsA.length - 1]].filter(Boolean),
    endpointsB: [pointsB[0], pointsB[pointsB.length - 1]].filter(Boolean),
    rungs: rungs.sort((first, second) => first.depth - second.depth),
  };
}
