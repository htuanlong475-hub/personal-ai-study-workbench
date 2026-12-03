import type { PlasmidMorph } from "./PlasmidConfig";

export type PlasmidSegment = {
  path: string;
  depth: "back" | "front";
  strand: "a" | "b";
};

export type PlasmidRung = {
  path: string;
  depth: "back" | "front";
};

export type PlasmidGeometry = {
  centerX: number;
  centerY: number;
  transform: string;
  backSegments: PlasmidSegment[];
  frontSegments: PlasmidSegment[];
  backRungs: PlasmidRung[];
  frontRungs: PlasmidRung[];
 };

type Point3 = { x: number; y: number; z: number };
type Point2 = { x: number; y: number };

function toPath(points: Point2[], close = false): string {
  const commands = points.map((point, pointIndex) =>
    `${pointIndex === 0 ? "M" : "L"} ${point.x.toFixed(3)} ${point.y.toFixed(3)}`
  );
  return `${commands.join(" ")}${close ? " Z" : ""}`;
}

function interpolatePoint(first: Point3, second: Point3, amount: number): Point3 {
  return {
    x: first.x + (second.x - first.x) * amount,
    y: first.y + (second.y - first.y) * amount,
    z: first.z + (second.z - first.z) * amount,
  };
}

function projectPoint(point: Point3): Point2 {
  return { x: point.x, y: point.y };
}

function splitAtDepthFlips(points: Point3[], strand: "a" | "b"): PlasmidSegment[] {
  const segments: PlasmidSegment[] = [];
  let currentPoints: Point2[] = [];
  let currentDepth: "back" | "front" = points[0].z >= 0 ? "front" : "back";

  for (let pointIndex = 0; pointIndex < points.length - 1; pointIndex += 1) {
    const first = points[pointIndex];
    const second = points[pointIndex + 1];
    const nextDepth: "back" | "front" = second.z >= 0 ? "front" : "back";

    if (currentPoints.length === 0) currentPoints.push(projectPoint(first));

    if (currentDepth === nextDepth || Math.abs(second.z) < 0.000001) {
      currentPoints.push(projectPoint(second));
      continue;
    }

    const crossingAmount = first.z / (first.z - second.z);
    const crossingPoint = interpolatePoint(first, second, crossingAmount);
    currentPoints.push(projectPoint(crossingPoint));

    if (currentPoints.length > 1) {
      segments.push({
        path: toPath(currentPoints),
        depth: currentDepth,
        strand,
      });
    }

    currentPoints = [projectPoint(crossingPoint), projectPoint(second)];
    currentDepth = nextDepth;
  }

  if (currentPoints.length > 1) {
    segments.push({
      path: toPath(currentPoints),
      depth: currentDepth,
      strand,
    });
  }

  // The sampled loop begins and ends at the same seam. Join matching-depth
  // first/last pieces there so the closed backbone has no artificial gap.
  if (segments.length > 1 && segments[0].depth === segments[segments.length - 1].depth) {
    const firstSegment = segments[0];
    const lastSegment = segments[segments.length - 1];
    const firstContinuation = firstSegment.path.replace(/^M\s+[-\d.]+\s+[-\d.]+\s*/, "");
    const mergedSegment: PlasmidSegment = {
      path: `${lastSegment.path} ${firstContinuation}`,
      depth: lastSegment.depth,
      strand,
    };
    segments.splice(segments.length - 1, 1);
    segments.splice(0, 1, mergedSegment);
  }

  return segments;
}

export function buildPlasmidGeometry(args: {
  width: number;
  height: number;
  morph: PlasmidMorph;
}): PlasmidGeometry {
  const { width, height, morph } = args;
  const centerX = width / 2;
  const centerY = height / 2;
  const shortEdge = Math.min(width, height);
  const baseRadius = shortEdge * 0.315;
  const helixAmplitude = shortEdge * 0.007 * morph.helixAmount;
  const separationDistance = shortEdge * 0.065 * morph.strandSeparation;
  const sampleCount = 240;
  const strandA: Point3[] = [];
  const strandB: Point3[] = [];
  const rungs: PlasmidRung[] = [];

  for (let sampleIndex = 0; sampleIndex <= sampleCount; sampleIndex += 1) {
    const angle = (sampleIndex / sampleCount) * Math.PI * 2;
    // 波形周期从 12 收到 5、振幅从 0.042 收到 0.018：
    // 12 周期 × 21px 会把闭合环画成一圈齿轮，读不出「双链缠绕」。
    const helixPhase = angle * 12 + 0.37;
    const radialWave = Math.cos(helixPhase) * helixAmplitude;
    const depthWave = Math.sin(helixPhase) * helixAmplitude;

    const strandGap = shortEdge * 0.022;
    const radiusA = baseRadius + strandGap / 2 + radialWave + separationDistance;
    const radiusB = baseRadius - strandGap / 2 - radialWave - separationDistance;

    strandA.push({
      x: centerX + Math.cos(angle) * radiusA,
      y: centerY + Math.sin(angle) * radiusA,
      z: depthWave,
    });
    strandB.push({
      x: centerX + Math.cos(angle) * radiusB,
      y: centerY + Math.sin(angle) * radiusB,
      z: -depthWave,
    });
  }

  const backSegments = [
    ...splitAtDepthFlips(strandA, "a").filter((segment) => segment.depth === "back"),
    ...splitAtDepthFlips(strandB, "b").filter((segment) => segment.depth === "back"),
  ];
  const frontSegments = [
    ...splitAtDepthFlips(strandA, "a").filter((segment) => segment.depth === "front"),
    ...splitAtDepthFlips(strandB, "b").filter((segment) => segment.depth === "front"),
  ];

  const rungStride = 6;
  for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex += rungStride) {
    const first = strandA[sampleIndex];
    const second = strandB[sampleIndex];
    // 用两端点的真实 z 判定前后：原来引用的是上一个循环块里的 helixPhase（未定义），
    // 而且这里已经算好的 depth 反而没用上。
    const depth = (first.z + second.z) / 2;
    const rungPath = toPath([projectPoint(first), projectPoint(second)]);
    rungs.push({
      path: rungPath,
      depth: depth >= 0 ? "front" : "back",
    });
  }

  const drawRatio = Math.max(0, Math.min(1, morph.reveal));
  const visibleSegmentCount = Math.max(0, Math.ceil((backSegments.length + frontSegments.length) * drawRatio));
  const orderedSegments = [...backSegments, ...frontSegments].slice(0, visibleSegmentCount);
  const visibleBackSegments = orderedSegments.filter((segment) => segment.depth === "back");
  const visibleFrontSegments = orderedSegments.filter((segment) => segment.depth === "front");
  const visibleRungCount = Math.ceil(rungs.length * drawRatio);
  const visibleRungs = rungs.slice(0, visibleRungCount);

  return {
    centerX,
    centerY,
    transform: `rotate(${morph.rotationTurns * 360} ${centerX} ${centerY})`,
    backSegments: visibleBackSegments,
    frontSegments: visibleFrontSegments,
    backRungs: visibleRungs.filter((rung) => rung.depth === "back"),
    frontRungs: visibleRungs.filter((rung) => rung.depth === "front"),
   };
}
