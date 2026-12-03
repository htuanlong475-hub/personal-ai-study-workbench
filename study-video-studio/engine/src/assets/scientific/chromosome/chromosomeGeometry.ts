import type { ChromosomeMorph } from "./ChromosomeConfig";
import { clampChromosomeUnit } from "./ChromosomeConfig";

export type ChromosomePath = {
  d: string;
  depth: number;
  sister: "left" | "right";
  arm: "upper" | "lower";
};

export type ChromosomeGeometry = {
  centerX: number;
  centerY: number;
  transform: string;
  chromatidPaths: ChromosomePath[];
  /** 每条姐妹染色单体各有一个着丝粒：分离时它们要各自跟着单体走，
   *  共用一个居中的着丝粒会让两条单体「飞出去而连接点留在原地」。 */
  centromeres: Array<{ cx: number; cy: number; rx: number; ry: number; depth: number }>;
  telomeres: Array<{ cx: number; cy: number; rx: number; ry: number; depth: number }>;
  outlinePaths: string[];
};

function formatPath(points: Array<{ x: number; y: number }>): string {
  return points.map((point, pointIndex) =>
    `${pointIndex === 0 ? "M" : "L"} ${point.x.toFixed(3)} ${point.y.toFixed(3)}`
  ).join(" ");
}

function cubicPoint(
  start: { x: number; y: number },
  controlA: { x: number; y: number },
  controlB: { x: number; y: number },
  end: { x: number; y: number },
  amount: number,
): { x: number; y: number } {
  const inverse = 1 - amount;
  return {
    x:
      inverse * inverse * inverse * start.x +
      3 * inverse * inverse * amount * controlA.x +
      3 * inverse * amount * amount * controlB.x +
      amount * amount * amount * end.x,
    y:
      inverse * inverse * inverse * start.y +
      3 * inverse * inverse * amount * controlA.y +
      3 * inverse * amount * amount * controlB.y +
      amount * amount * amount * end.y,
  };
}

function buildChromatidCurve(args: {
  centerX: number;
  centerY: number;
  sign: number;
  sisterOffset: number;
  armLength: number;
  armSpread: number;
  sampleCount: number;
}): {
  upperPath: string;
  lowerPath: string;
  upperTip: { x: number; y: number };
  lowerTip: { x: number; y: number };
  /** 这条单体的着丝粒位置（两条臂的交汇点） */
  centromereAt: { x: number; y: number };
} {
  const { centerX, centerY, sign, sisterOffset, armLength, armSpread, sampleCount } = args;
  const lateral = sign * (sisterOffset + armSpread * armLength * 0.42);
  const centromereX = centerX + lateral;
  const diagonalReach = armLength * 0.46 * (1 - armSpread * 0.88);
  const upperStart = { x: centromereX, y: centerY - 10 };
  const upperEnd = {
    x: centerX + sign * diagonalReach + lateral,
    y: centerY - armLength,
  };
  const upperControlA = { x: centromereX + sign * diagonalReach * 0.22, y: centerY - armLength * 0.34 };
  const upperControlB = { x: upperEnd.x - sign * diagonalReach * 0.18, y: centerY - armLength * 0.78 };

  // 每条姐妹单体是「上臂 + 下臂同向外张」的一条连续曲线：
  // 左单体 = 左上→左下，右单体 = 右上→右下，两条合起来才是 X。
  // 原实现让下臂反向（S 形），idle 时看着也像 X，一分离就崩成 V。
  const lowerStart = { x: centromereX, y: centerY + 10 };
  const lowerEnd = {
    x: centerX + sign * diagonalReach + lateral,
    y: centerY + armLength,
  };
  const lowerControlA = { x: centromereX + sign * diagonalReach * 0.22, y: centerY + armLength * 0.34 };
  const lowerControlB = { x: lowerEnd.x - sign * diagonalReach * 0.18, y: centerY + armLength * 0.78 };

  const upperPoints = Array.from({ length: sampleCount + 1 }, (_, sampleIndex) =>
    cubicPoint(upperStart, upperControlA, upperControlB, upperEnd, sampleIndex / sampleCount)
  );
  const lowerPoints = Array.from({ length: sampleCount + 1 }, (_, sampleIndex) =>
    cubicPoint(lowerStart, lowerControlA, lowerControlB, lowerEnd, sampleIndex / sampleCount)
  );

  return {
    upperPath: formatPath(upperPoints),
    lowerPath: formatPath(lowerPoints),
    upperTip: upperEnd,
    lowerTip: lowerEnd,
    centromereAt: { x: centromereX, y: centerY },
  };
}

export function buildChromosomeGeometry(args: {
  width: number;
  height: number;
  basePairCount: number;
  morph: ChromosomeMorph;
}): ChromosomeGeometry {
  const { width, height, basePairCount, morph } = args;
  const centerX = width / 2;
  const centerY = height / 2;
  const unit = Math.min(width, height);
  const armLength = unit * (0.29 + morph.armSpread * 0.13);
  // 分离幅度上限压到 0.16：0.34 会让两条单体横向飞出得比臂长还远，形态崩成 V。
  const sisterOffset = unit * (0.058 + morph.sisterSeparation * 0.16);
  const sampleCount = Math.max(12, Math.min(80, Math.round(basePairCount)));
  const visibleRatio = clampChromosomeUnit(morph.reveal);
  const visibleSamples = Math.max(2, Math.floor(sampleCount * visibleRatio));
  const chromatidPaths: ChromosomePath[] = [];
  const telomeres: ChromosomeGeometry["telomeres"] = [];
  const outlinePaths: string[] = [];

  const leftChromatid = buildChromatidCurve({
    centerX, centerY, sign: -1, sisterOffset, armLength,
    armSpread: morph.armSpread, sampleCount: visibleSamples,
  });
  const rightChromatid = buildChromatidCurve({
    centerX, centerY, sign: 1, sisterOffset, armLength,
    armSpread: morph.armSpread, sampleCount: visibleSamples,
  });

  const chromatidSets = [
    { curve: leftChromatid, sister: "left" as const, depth: -1 },
    { curve: rightChromatid, sister: "right" as const, depth: 1 },
  ];

  for (const chromatid of chromatidSets) {
    chromatidPaths.push(
      { d: chromatid.curve.upperPath, depth: chromatid.depth, sister: chromatid.sister, arm: "upper" },
      { d: chromatid.curve.lowerPath, depth: chromatid.depth, sister: chromatid.sister, arm: "lower" },
    );
    telomeres.push(
      { cx: chromatid.curve.upperTip.x, cy: chromatid.curve.upperTip.y, rx: 10, ry: 10, depth: chromatid.depth },
      { cx: chromatid.curve.lowerTip.x, cy: chromatid.curve.lowerTip.y, rx: 10, ry: 10, depth: chromatid.depth },
    );
  }

  const centromeres = chromatidSets.map((chromatid) => ({
    cx: chromatid.curve.centromereAt.x,
    cy: chromatid.curve.centromereAt.y,
    rx: unit * (0.047 + morph.sisterSeparation * 0.012),
    ry: unit * 0.065,
    depth: chromatid.depth,
  }));

  const transform = `rotate(${morph.rotationTurns * 360} ${centerX} ${centerY})`;

  return {
    centerX,
    centerY,
    transform,
    chromatidPaths: chromatidPaths.sort((first, second) => first.depth - second.depth),
    centromeres,
    telomeres: telomeres.sort((first, second) => first.depth - second.depth),
    outlinePaths,
  };
}
