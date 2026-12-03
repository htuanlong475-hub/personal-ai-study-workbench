import { clamp, easeInOutQuad, hash, lerp, px, smoothstep } from '../../../lib/anim';
import {
  LIPID_BILAYER_DEFAULTS,
  type LipidBilayerDetail,
  type LipidBilayerOpening,
  type LipidBilayerPort,
  type LipidBilayerPortMap,
  type LipidBilayerSpec,
  type LipidBilayerState,
  type LipidBilayerViewMode,
} from './lipidBilayerConfig';

export interface LipidBilayerPoint {
  x: number;
  y: number;
}

export interface LipidBilayerCurveFrame {
  x: number;
  y: number;
  tx: number;
  ty: number;
  /** Outward extracellular (upward) unit normal. */
  nx: number;
  ny: number;
}

export interface LipidBilayerSegmentData {
  xStart: number;
  xEnd: number;
  leftOpening: boolean;
  rightOpening: boolean;
  /** Full outer silhouette for drop shadow. */
  shadowPath: string;
  /** Warm hydrophobic core band path. */
  corePath: string;
  /** Midplane leaflet interface curve inside the hydrophobic core. */
  midplanePath: string;
  /** Sleek-mode upper polar leaflet ribbon path. */
  upperRibbonPath: string;
  /** Sleek-mode lower polar leaflet ribbon path. */
  lowerRibbonPath: string;
  /** Top-left Bauhaus rim gloss curve along the upper leaflet. */
  glossPath: string;
  /** Subtle bead rhythm markers for sleek mode. */
  sleekBeads: Array<{ x: number; y: number; r: number; leaflet: 'upper' | 'lower' }>;
}

export interface LipidBilayerPhospholipid {
  id: string;
  leaflet: 'upper' | 'lower';
  headX: number;
  headY: number;
  headR: number;
  glossX: number;
  glossY: number;
  glossR: number;
  tail1Path: string;
  tail2Path: string;
  /** Depth tint factor in [-0.2, 0.2] for subtle organic variation. */
  depthOffset: number;
  /** Whether the phospholipid sits directly adjacent to an opening wall. */
  isEdgeLipid: boolean;
}

export interface LipidBilayerCholesterol {
  id: string;
  leaflet: 'upper' | 'lower';
  bodyPath: string;
  ohX: number;
  ohY: number;
  ohR: number;
}

export interface LipidBilayerGlycolipid {
  id: string;
  stemPath: string;
  sugars: Array<{ x: number; y: number; r: number }>;
}

export interface LipidBilayerLabelAnchor {
  extracellular: LipidBilayerPoint;
  core: LipidBilayerPoint;
  cytosolic: LipidBilayerPoint;
}

export interface LipidBilayerGeometryData {
  scaleX: number;
  scaleY: number;
  viewMode: LipidBilayerViewMode;
  detail: LipidBilayerDetail;
  state: LipidBilayerState;
  halfCore: number;
  headRadius: number;
  segments: LipidBilayerSegmentData[];
  phospholipids: LipidBilayerPhospholipid[];
  cholesterols: LipidBilayerCholesterol[];
  glycolipids: LipidBilayerGlycolipid[];
  labels: LipidBilayerLabelAnchor;
  ports: LipidBilayerPortMap;
}

const CANONICAL_HALF_SPAN = 236;

interface SpanInterval {
  xStart: number;
  xEnd: number;
  leftOpening: boolean;
  rightOpening: boolean;
}

function makePort(
  x: number,
  y: number,
  nx: number,
  ny: number,
  scaleX: number,
  scaleY: number
): LipidBilayerPort {
  const sx = x * scaleX;
  const sy = y * scaleY;
  const snx = nx / (scaleX || 1);
  const sny = ny / (scaleY || 1);
  const len = Math.hypot(snx, sny) || 1;
  return {
    x: Number(px(sx)),
    y: Number(px(sy)),
    nx: Number(px(snx / len, 3)),
    ny: Number(px(sny / len, 3)),
  };
}

function evalCenterlineY(
  x: number,
  state: LipidBilayerState,
  progress: number,
  idlePhase: number
): number {
  const p = easeInOutQuad(clamp(progress, 0, 1));
  const phaseRad = idlePhase * Math.PI * 2;
  const u = x / CANONICAL_HALF_SPAN; // [-1, 1]

  if (state === 'invaginating') {
    // Classic clathrin/endocytic pit: smooth central downward bowl with gentle raised shoulders
    const pitGaussian = Math.exp(-(x * x) / (2 * 64 * 64));
    const shoulderL = Math.exp(-Math.pow(x + 114, 2) / (2 * 44 * 44));
    const shoulderR = Math.exp(-Math.pow(x - 114, 2) / (2 * 44 * 44));
    const pitOffset = p * (44 * pitGaussian - 6.5 * (shoulderL + shoulderR)) - p * 8;
    const ripple = Math.sin(u * Math.PI * 2.2 - phaseRad) * 1.8;
    return pitOffset + ripple;
  }

  if (state === 'curving') {
    // Smooth global arch / cell-cortex curvature
    const arch = p * (26 * (u * u) - 18 * (1 - u * u * 0.65));
    const ripple = Math.sin(u * Math.PI * 2 - phaseRad) * 2.0;
    return arch + ripple;
  }

  // 'fluid' state: gentle lateral traveling wave across the bilayer
  const waveAmp = lerp(3.4, 5.8, p);
  const primary = Math.sin(u * Math.PI * 2.1 - phaseRad) * waveAmp;
  const harmonic = Math.cos(u * Math.PI * 4.2 + phaseRad) * (waveAmp * 0.24);
  return primary + harmonic;
}

function evalCurveFrame(
  x: number,
  state: LipidBilayerState,
  progress: number,
  idlePhase: number
): LipidBilayerCurveFrame {
  const eps = 0.75;
  const y = evalCenterlineY(x, state, progress, idlePhase);
  const yPrev = evalCenterlineY(x - eps, state, progress, idlePhase);
  const yNext = evalCenterlineY(x + eps, state, progress, idlePhase);
  const dydx = (yNext - yPrev) / (2 * eps);
  const len = Math.hypot(1, dydx) || 1;
  const tx = 1 / len;
  const ty = dydx / len;
  // Outward extracellular normal (points upward when flat: nx = 0, ny = -1)
  const nx = ty;
  const ny = -tx;
  return { x, y, tx, ty, nx, ny };
}

function offsetPoint(frame: LipidBilayerCurveFrame, normalDist: number, tangentDist = 0): LipidBilayerPoint {
  return {
    x: frame.x + frame.nx * normalDist + frame.tx * tangentDist,
    y: frame.y + frame.ny * normalDist + frame.ty * tangentDist,
  };
}

function buildPolylinePath(points: LipidBilayerPoint[]): string {
  if (points.length === 0) return '';
  return points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.x)} ${px(pt.y)}`)
    .join(' ');
}

function buildRibbonPath(
  xStart: number,
  xEnd: number,
  topOffset: number,
  botOffset: number,
  capRadius: number,
  state: LipidBilayerState,
  progress: number,
  idlePhase: number
): string {
  const span = Math.max(1, xEnd - xStart);
  const steps = Math.max(8, Math.round(span / 10));
  const upperPts: LipidBilayerPoint[] = [];
  const lowerPts: LipidBilayerPoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const x = lerp(xStart, xEnd, i / steps);
    const f = evalCurveFrame(x, state, progress, idlePhase);
    upperPts.push(offsetPoint(f, topOffset));
    lowerPts.push(offsetPoint(f, botOffset));
  }

  const fStart = evalCurveFrame(xStart, state, progress, idlePhase);
  const fEnd = evalCurveFrame(xEnd, state, progress, idlePhase);

  const rCap = Math.min(capRadius, Math.abs(topOffset - botOffset) * 0.52);
  const endCtrl1 = offsetPoint(fEnd, topOffset, rCap);
  const endCtrl2 = offsetPoint(fEnd, botOffset, rCap);
  const startCtrl1 = offsetPoint(fStart, botOffset, -rCap);
  const startCtrl2 = offsetPoint(fStart, topOffset, -rCap);

  const parts: string[] = [];
  parts.push(`M ${px(upperPts[0].x)} ${px(upperPts[0].y)}`);
  for (let i = 1; i < upperPts.length; i++) {
    parts.push(`L ${px(upperPts[i].x)} ${px(upperPts[i].y)}`);
  }
  parts.push(
    `C ${px(endCtrl1.x)} ${px(endCtrl1.y)}, ${px(endCtrl2.x)} ${px(endCtrl2.y)}, ${px(lowerPts[lowerPts.length - 1].x)} ${px(lowerPts[lowerPts.length - 1].y)}`
  );
  for (let i = lowerPts.length - 2; i >= 0; i--) {
    parts.push(`L ${px(lowerPts[i].x)} ${px(lowerPts[i].y)}`);
  }
  parts.push(
    `C ${px(startCtrl1.x)} ${px(startCtrl1.y)}, ${px(startCtrl2.x)} ${px(startCtrl2.y)}, ${px(upperPts[0].x)} ${px(upperPts[0].y)} Z`
  );

  return parts.join(' ');
}

function normalizeIntervals(openings: LipidBilayerOpening[], scaleX: number): SpanInterval[] {
  const minX = -CANONICAL_HALF_SPAN;
  const maxX = CANONICAL_HALF_SPAN;
  const invScale = scaleX > 0 ? 1 / scaleX : 1;

  const gaps = openings
    .filter((o) => Number.isFinite(o.center) && Number.isFinite(o.width) && o.width > 2)
    .map((o) => {
      const c = o.center * invScale;
      const halfW = (o.width * invScale) / 2;
      return {
        lo: clamp(c - halfW, minX + 18, maxX - 18),
        hi: clamp(c + halfW, minX + 18, maxX - 18),
      };
    })
    .filter((g) => g.hi - g.lo > 2)
    .sort((a, b) => a.lo - b.lo);

  const mergedGaps: Array<{ lo: number; hi: number }> = [];
  for (const g of gaps) {
    const prev = mergedGaps[mergedGaps.length - 1];
    if (prev && g.lo <= prev.hi + 4) {
      prev.hi = Math.max(prev.hi, g.hi);
    } else {
      mergedGaps.push({ lo: g.lo, hi: g.hi });
    }
  }

  const segments: SpanInterval[] = [];
  let cursor = minX;
  let leftIsOpening = false;

  for (const g of mergedGaps) {
    if (g.lo - cursor >= 14) {
      segments.push({
        xStart: cursor,
        xEnd: g.lo,
        leftOpening: leftIsOpening,
        rightOpening: true,
      });
    }
    cursor = g.hi;
    leftIsOpening = true;
  }

  if (maxX - cursor >= 14) {
    segments.push({
      xStart: cursor,
      xEnd: maxX,
      leftOpening: leftIsOpening,
      rightOpening: false,
    });
  }

  if (segments.length === 0) {
    segments.push({
      xStart: minX,
      xEnd: maxX,
      leftOpening: false,
      rightOpening: false,
    });
  }

  return segments;
}

function buildTailPath(
  frame: LipidBilayerCurveFrame,
  leaflet: 'upper' | 'lower',
  headDist: number,
  tailLen: number,
  lateralSign: -1 | 1,
  seed: number,
  idlePhase: number,
  tiltFactor: number,
  isCutaway: boolean
): string {
  const dir = leaflet === 'upper' ? 1 : -1;
  // Unit vector from head inward toward midplane
  const inNx = -frame.nx * dir;
  const inNy = -frame.ny * dir;
  // Lateral spacing between the twin tails
  const rootLat = lateralSign * (isCutaway ? 3.8 : 3.2);
  const startPt = offsetPoint(frame, headDist * dir, rootLat);

  const phaseRad = idlePhase * Math.PI * 2;
  const wiggle = Math.sin(phaseRad + seed * 6.283) * 1.45;
  const hasCisKink = isCutaway && lateralSign === 1 && hash(seed, 19) > 0.62;
  const kinkBias = hasCisKink ? lateralSign * 3.1 : 0;
  const swayDir = hash(seed, 7) > 0.5 ? 1 : -1;
  const waveAmp = (isCutaway ? 2.6 : 1.9) * swayDir;
  const tiltDrift = tiltFactor * 4.5;

  const p1 = {
    x: startPt.x + inNx * (tailLen * 0.34) + frame.tx * (waveAmp + wiggle * 0.45 + tiltDrift * 0.35),
    y: startPt.y + inNy * (tailLen * 0.34) + frame.ty * (waveAmp + wiggle * 0.45 + tiltDrift * 0.35),
  };
  const p2 = {
    x:
      startPt.x +
      inNx * (tailLen * 0.68) +
      frame.tx * (-waveAmp * 0.85 + kinkBias * 0.65 + wiggle * 0.75 + tiltDrift * 0.7),
    y:
      startPt.y +
      inNy * (tailLen * 0.68) +
      frame.ty * (-waveAmp * 0.85 + kinkBias * 0.65 + wiggle * 0.75 + tiltDrift * 0.7),
  };
  const p3 = {
    x:
      startPt.x +
      inNx * tailLen +
      frame.tx * (lateralSign * 0.9 + kinkBias + wiggle + tiltDrift),
    y:
      startPt.y +
      inNy * tailLen +
      frame.ty * (lateralSign * 0.9 + kinkBias + wiggle + tiltDrift),
  };

  return `M ${px(startPt.x)} ${px(startPt.y)} C ${px(p1.x)} ${px(p1.y)}, ${px(p2.x)} ${px(p2.y)}, ${px(p3.x)} ${px(p3.y)}`;
}

function buildCholesterolPlaque(
  frame: LipidBilayerCurveFrame,
  leaflet: 'upper' | 'lower',
  halfCore: number,
  id: string
): LipidBilayerCholesterol {
  const dir = leaflet === 'upper' ? 1 : -1;
  const topD = (halfCore - 4) * dir;
  const midD = (halfCore - 14) * dir;
  const botD = (halfCore - 24) * dir;
  const w = 4.2;

  const pTop = offsetPoint(frame, topD, 0);
  const pTopR = offsetPoint(frame, topD - 3 * dir, w);
  const pMidR = offsetPoint(frame, midD, w * 0.92);
  const pBot = offsetPoint(frame, botD, 0);
  const pMidL = offsetPoint(frame, midD, -w * 0.92);
  const pTopL = offsetPoint(frame, topD - 3 * dir, -w);
  const ohPt = offsetPoint(frame, (halfCore - 1) * dir, 0);

  const bodyPath = [
    `M ${px(pTop.x)} ${px(pTop.y)}`,
    `L ${px(pTopR.x)} ${px(pTopR.y)}`,
    `L ${px(pMidR.x)} ${px(pMidR.y)}`,
    `L ${px(pBot.x)} ${px(pBot.y)}`,
    `L ${px(pMidL.x)} ${px(pMidL.y)}`,
    `L ${px(pTopL.x)} ${px(pTopL.y)} Z`,
  ].join(' ');

  return {
    id,
    leaflet,
    bodyPath,
    ohX: Number(px(ohPt.x)),
    ohY: Number(px(ohPt.y)),
    ohR: 2.3,
  };
}

function buildGlycolipid(
  frame: LipidBilayerCurveFrame,
  headDist: number,
  headR: number,
  seed: number,
  id: string
): LipidBilayerGlycolipid {
  const base = offsetPoint(frame, headDist + headR - 1, 0);
  const bend = (hash(seed, 41) - 0.5) * 10;
  const n1 = offsetPoint(frame, headDist + headR + 10, bend * 0.35);
  const n2 = offsetPoint(frame, headDist + headR + 20, bend * 0.85);
  const n3 = offsetPoint(frame, headDist + headR + 27, bend * 1.1 + 7.5);
  const n4 = offsetPoint(frame, headDist + headR + 26, bend * 0.7 - 7);

  const stemPath = [
    `M ${px(base.x)} ${px(base.y)}`,
    `L ${px(n1.x)} ${px(n1.y)}`,
    `L ${px(n2.x)} ${px(n2.y)}`,
    `L ${px(n3.x)} ${px(n3.y)}`,
    `M ${px(n2.x)} ${px(n2.y)}`,
    `L ${px(n4.x)} ${px(n4.y)}`,
  ].join(' ');

  return {
    id,
    stemPath,
    sugars: [
      { x: Number(px(n1.x)), y: Number(px(n1.y)), r: 3.1 },
      { x: Number(px(n2.x)), y: Number(px(n2.y)), r: 3.1 },
      { x: Number(px(n3.x)), y: Number(px(n3.y)), r: 2.8 },
      { x: Number(px(n4.x)), y: Number(px(n4.y)), r: 2.8 },
    ],
  };
}

export function buildLipidBilayerGeometry(spec: LipidBilayerSpec = {}): LipidBilayerGeometryData {
  const width = spec.width ?? LIPID_BILAYER_DEFAULTS.width;
  const height = spec.height ?? LIPID_BILAYER_DEFAULTS.height;
  const viewMode = spec.viewMode ?? LIPID_BILAYER_DEFAULTS.viewMode;
  const detail = spec.detail ?? LIPID_BILAYER_DEFAULTS.detail;
  const state = spec.state ?? LIPID_BILAYER_DEFAULTS.state;
  const progress = clamp(spec.progress ?? LIPID_BILAYER_DEFAULTS.progress, 0, 1);
  const idlePhase = spec.idlePhase ?? LIPID_BILAYER_DEFAULTS.idlePhase;
  const openings = spec.openings ?? LIPID_BILAYER_DEFAULTS.openings;

  const scaleX = width / LIPID_BILAYER_DEFAULTS.width;
  const scaleY = height / LIPID_BILAYER_DEFAULTS.height;
  const isCutaway = viewMode === 'cutaway';

  const halfCore = isCutaway ? 34 : 28;
  const headRadius = isCutaway ? 11.2 : 12.2;
  const headCenterOffset = halfCore + 3.2;
  const outerSurfaceOffset = headCenterOffset + headRadius;
  const sleekBandThickness = isCutaway ? 16 : 15;

  const intervals = normalizeIntervals(openings, scaleX);

  const segments: LipidBilayerSegmentData[] = [];
  const phospholipids: LipidBilayerPhospholipid[] = [];
  const cholesterols: LipidBilayerCholesterol[] = [];
  const glycolipids: LipidBilayerGlycolipid[] = [];

  const headSpacing = isCutaway ? 25.5 : 28.5;

  intervals.forEach((seg, segIdx) => {
    const coreCapR = seg.leftOpening || seg.rightOpening ? 11 : 14;
    const shadowOuter = detail === 'sleek' ? halfCore + sleekBandThickness : outerSurfaceOffset;

    const shadowPath = buildRibbonPath(
      seg.xStart,
      seg.xEnd,
      shadowOuter,
      -shadowOuter,
      16,
      state,
      progress,
      idlePhase
    );
    const corePath = buildRibbonPath(
      seg.xStart,
      seg.xEnd,
      halfCore,
      -halfCore,
      coreCapR,
      state,
      progress,
      idlePhase
    );

    const upperRibbonPath = buildRibbonPath(
      seg.xStart,
      seg.xEnd,
      halfCore + sleekBandThickness,
      halfCore - 2,
      10,
      state,
      progress,
      idlePhase
    );
    const lowerRibbonPath = buildRibbonPath(
      seg.xStart,
      seg.xEnd,
      -(halfCore - 2),
      -(halfCore + sleekBandThickness),
      10,
      state,
      progress,
      idlePhase
    );

    // Midplane curve & top-left rim gloss curve
    const span = seg.xEnd - seg.xStart;
    const midSteps = Math.max(6, Math.round(span / 14));
    const midPts: LipidBilayerPoint[] = [];
    const glossPts: LipidBilayerPoint[] = [];
    const glossStart = seg.xStart + Math.min(18, span * 0.14);
    const glossEnd = seg.xEnd - Math.min(18, span * 0.14);

    for (let i = 0; i <= midSteps; i++) {
      const t = i / midSteps;
      const mx = lerp(seg.xStart + 6, seg.xEnd - 6, t);
      const mf = evalCurveFrame(mx, state, progress, idlePhase);
      midPts.push({ x: mf.x, y: mf.y });

      if (glossEnd > glossStart + 8) {
        const gx = lerp(glossStart, glossEnd, t);
        const gf = evalCurveFrame(gx, state, progress, idlePhase);
        const glossDist =
          detail === 'sleek' ? halfCore + sleekBandThickness - 5.2 : outerSurfaceOffset - 3.2;
        glossPts.push(offsetPoint(gf, glossDist));
      }
    }

    // Sleek-mode subtle rhythm beads
    const sleekBeads: LipidBilayerSegmentData['sleekBeads'] = [];
    if (detail === 'sleek') {
      const beadCount = Math.max(2, Math.floor((span - 16) / 26));
      for (let i = 0; i < beadCount; i++) {
        const t = beadCount === 1 ? 0.5 : i / (beadCount - 1);
        const bx = lerp(seg.xStart + 12, seg.xEnd - 12, t);
        const bf = evalCurveFrame(bx, state, progress, idlePhase);
        const uPt = offsetPoint(bf, halfCore + sleekBandThickness * 0.48);
        const lPt = offsetPoint(bf, -(halfCore + sleekBandThickness * 0.48));
        sleekBeads.push({ x: Number(px(uPt.x)), y: Number(px(uPt.y)), r: 3.1, leaflet: 'upper' });
        sleekBeads.push({ x: Number(px(lPt.x)), y: Number(px(lPt.y)), r: 3.1, leaflet: 'lower' });
      }
    }

    segments.push({
      xStart: seg.xStart,
      xEnd: seg.xEnd,
      leftOpening: seg.leftOpening,
      rightOpening: seg.rightOpening,
      shadowPath,
      corePath,
      midplanePath: buildPolylinePath(midPts),
      upperRibbonPath,
      lowerRibbonPath,
      glossPath: buildPolylinePath(glossPts),
      sleekBeads,
    });

    // Molecular-mode phospholipids, cholesterol plaques, and glycolipids
    if (detail === 'molecular') {
      const usableSpan = Math.max(0, span - headRadius * 1.4);
      const count = Math.max(1, Math.floor(usableSpan / headSpacing) + 1);
      const pad = headRadius * 0.72;

      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const x = lerp(seg.xStart + pad, seg.xEnd - pad, t);
        const f = evalCurveFrame(x, state, progress, idlePhase);

        // Compute natural opening-edge tilt & tuck so heads hug transmembrane protein walls
        const distLeft = x - seg.xStart;
        const distRight = seg.xEnd - x;
        const nearLeftOpening = seg.leftOpening ? 1 - smoothstep(0, 38, distLeft) : 0;
        const nearRightOpening = seg.rightOpening ? 1 - smoothstep(0, 38, distRight) : 0;
        const edgeInfluence = Math.max(nearLeftOpening, nearRightOpening);
        const tiltFactor = nearRightOpening - nearLeftOpening; // positive near right opening, negative near left
        const isEdgeLipid = edgeInfluence > 0.35;

        const seedBase = segIdx * 100 + i * 7;
        const bob = Math.sin(idlePhase * Math.PI * 2 + seedBase * 0.55) * 1.1;

        (['upper', 'lower'] as const).forEach((leaflet, lIdx) => {
          const dir = leaflet === 'upper' ? 1 : -1;
          const seed = seedBase + lIdx * 31;
          // Edge lipids tuck slightly inward toward the hydrophobic core & tilt toward the opening
          const tuck = edgeInfluence * 3.8;
          const tangentShift = tiltFactor * 3.4;
          const headDist = headCenterOffset - tuck + bob * dir;
          const headPt = offsetPoint(f, headDist * dir, tangentShift);

          // Top-left specular highlight dot on every polar head
          const glossOffset = headRadius * 0.34;
          const glossX = headPt.x - glossOffset * 0.92;
          const glossY = headPt.y - glossOffset * 0.85;

          const tailLen = halfCore - 3.5 - tuck * 0.45;
          const tailStartDist = headDist - headRadius * 0.78;

          const tail1Path = buildTailPath(
            f,
            leaflet,
            tailStartDist,
            tailLen,
            -1,
            seed,
            idlePhase,
            -tiltFactor * 0.65,
            isCutaway
          );
          const tail2Path = buildTailPath(
            f,
            leaflet,
            tailStartDist,
            tailLen,
            1,
            seed + 13,
            idlePhase,
            -tiltFactor * 0.65,
            isCutaway
          );

          phospholipids.push({
            id: `pl-${segIdx}-${i}-${leaflet}`,
            leaflet,
            headX: Number(px(headPt.x)),
            headY: Number(px(headPt.y)),
            headR: Number(px(headRadius * (1 - edgeInfluence * 0.05))),
            glossX: Number(px(glossX)),
            glossY: Number(px(glossY)),
            glossR: Number(px(headRadius * 0.28)),
            tail1Path,
            tail2Path,
            depthOffset: (hash(seed, 5) - 0.5) * 0.24,
            isEdgeLipid,
          });
        });

        // Occasional cholesterol intercalation plaques nestled between phospholipid pairs (cutaway only)
        if (isCutaway && i < count - 1 && !isEdgeLipid) {
          const cholRoll = hash(segIdx * 53 + i, 11);
          if (cholRoll > 0.68) {
            const nextX = lerp(seg.xStart + pad, seg.xEnd - pad, (i + 1) / (count - 1));
            const midX = (x + nextX) / 2;
            const cf = evalCurveFrame(midX, state, progress, idlePhase);
            const cholLeaflet: 'upper' | 'lower' = cholRoll > 0.84 ? 'lower' : 'upper';
            cholesterols.push(
              buildCholesterolPlaque(cf, cholLeaflet, halfCore, `chol-${segIdx}-${i}`)
            );
          }
        }

        // Occasional extracellular glycolipid oligosaccharide chains (cutaway only)
        if (isCutaway && !isEdgeLipid && i > 0 && i < count - 1) {
          const glycoRoll = hash(segIdx * 71 + i, 29);
          if (glycoRoll > 0.83) {
            glycolipids.push(
              buildGlycolipid(f, headCenterOffset, headRadius, seedBase + 5, `glyco-${segIdx}-${i}`)
            );
          }
        }
      }
    }
  });

  // Compute canonical ports
  const fCenter = evalCurveFrame(0, state, progress, idlePhase);
  const fLeft = evalCurveFrame(-CANONICAL_HALF_SPAN, state, progress, idlePhase);
  const fRight = evalCurveFrame(CANONICAL_HALF_SPAN, state, progress, idlePhase);

  const surfaceDist = detail === 'sleek' ? halfCore + sleekBandThickness : outerSurfaceOffset;
  const extraCenterPt = offsetPoint(fCenter, surfaceDist);
  const cytoCenterPt = offsetPoint(fCenter, -surfaceDist);

  const ports: LipidBilayerPortMap = {
    extracellularCenter: makePort(
      extraCenterPt.x,
      extraCenterPt.y,
      fCenter.nx,
      fCenter.ny,
      scaleX,
      scaleY
    ),
    hydrophobicCore: makePort(fCenter.x, fCenter.y, fCenter.nx, fCenter.ny, scaleX, scaleY),
    cytosolicCenter: makePort(
      cytoCenterPt.x,
      cytoCenterPt.y,
      -fCenter.nx,
      -fCenter.ny,
      scaleX,
      scaleY
    ),
    leftEdge: makePort(fLeft.x, fLeft.y, -fLeft.tx, -fLeft.ty, scaleX, scaleY),
    rightEdge: makePort(fRight.x, fRight.y, fRight.tx, fRight.ty, scaleX, scaleY),
  };

  // Dynamically attach opening0, opening1, ... for every opening in spec.openings
  const invScaleX = scaleX > 0 ? 1 / scaleX : 1;
  openings.forEach((op, idx) => {
    const cx = clamp(op.center * invScaleX, -CANONICAL_HALF_SPAN + 18, CANONICAL_HALF_SPAN - 18);
    const fOp = evalCurveFrame(cx, state, progress, idlePhase);
    ports[`opening${idx}`] = makePort(fOp.x, fOp.y, fOp.nx, fOp.ny, scaleX, scaleY);
  });

  // Compute clean label anchor positions (in canonical unscaled coordinates)
  const labelCoreX = openings.some((o) => Math.abs(o.center * invScaleX) < (o.width * invScaleX) / 2 + 24)
    ? -CANONICAL_HALF_SPAN * 0.56
    : 0;
  const fLabelCore = evalCurveFrame(labelCoreX, state, progress, idlePhase);
  const extraLabelPt = offsetPoint(fCenter, surfaceDist + 22);
  const cytoLabelPt = offsetPoint(fCenter, -(surfaceDist + 24));

  return {
    scaleX,
    scaleY,
    viewMode,
    detail,
    state,
    halfCore,
    headRadius,
    segments,
    phospholipids,
    cholesterols,
    glycolipids,
    labels: {
      extracellular: { x: Number(px(extraLabelPt.x)), y: Number(px(extraLabelPt.y)) },
      core: { x: Number(px(fLabelCore.x)), y: Number(px(fLabelCore.y + 4)) },
      cytosolic: { x: Number(px(cytoLabelPt.x)), y: Number(px(cytoLabelPt.y)) },
    },
    ports,
  };
}

export function getLipidBilayerPorts(spec: LipidBilayerSpec = {}): LipidBilayerPortMap {
  return buildLipidBilayerGeometry(spec).ports;
}
