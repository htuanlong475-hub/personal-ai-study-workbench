import { clamp, easeOutQuad, hash, px } from '../../../lib/anim';
import {
  CELL_PANORAMA_DEFAULTS,
  CELL_PANORAMA_ORGANELLES,
  type CellPanoramaPort,
  type CellPanoramaPortMap,
  type CellPanoramaSpec,
} from './cellPanoramaConfig';

export interface CellMembranePoint {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export interface CellPanoramaGeometryData {
  scaleX: number;
  scaleY: number;
  outerPath: string;
  innerPath: string;
  cutawayRimPath: string;
  glossPath: string;
  microtubules: Array<{ d: string; cargoX: number; cargoY: number; active: boolean }>;
  nuclearEnvelopeOuter: string;
  nuclearEnvelopeInner: string;
  nuclearPores: Array<{ x: number; y: number; angleDeg: number }>;
  erCisternae: string[];
  erRibosomes: Array<{ x: number; y: number; r: number }>;
  golgiCisternae: string[];
  golgiVesicles: Array<{ x: number; y: number; r: number }>;
  focusRing: { cx: number; cy: number; rx: number; ry: number } | null;
  focusDimFactor: number;
  ports: CellPanoramaPortMap;
}

function organicRadiusOffset(theta: number, phase: number): number {
  const wave = Math.sin(2 * theta - 0.5 + phase) * 0.045
    + Math.cos(3 * theta + 0.9 - phase * 0.5) * 0.032
    + Math.sin(5 * theta - 0.4) * 0.014;
  return 1 + wave;
}

function sampleCellBoundary(
  theta: number,
  rx: number,
  ry: number,
  phase: number
): CellMembranePoint {
  const k = organicRadiusOffset(theta, phase);
  const x = Math.cos(theta) * rx * k;
  const y = Math.sin(theta) * ry * k;
  const eps = 0.01;
  const k1 = organicRadiusOffset(theta - eps, phase);
  const k2 = organicRadiusOffset(theta + eps, phase);
  const dx = Math.cos(theta + eps) * rx * k2 - Math.cos(theta - eps) * rx * k1;
  const dy = Math.sin(theta + eps) * ry * k2 - Math.sin(theta - eps) * ry * k1;
  const len = Math.hypot(dx, dy) || 1;
  // Outward normal for clockwise/CCW parametric curve
  let nx = dy / len;
  let ny = -dx / len;
  if (nx * x + ny * y < 0) {
    nx = -nx;
    ny = -ny;
  }
  return { x, y, nx, ny };
}

function buildClosedSmoothPath(pts: Array<{ x: number; y: number }>): string {
  const n = pts.length;
  if (n < 3) return '';
  let d = '';
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    if (i === 0) {
      d += `M ${px(p1.x)} ${px(p1.y)}`;
    }
    d += ` C ${px(c1x)} ${px(c1y)}, ${px(c2x)} ${px(c2y)}, ${px(p2.x)} ${px(p2.y)}`;
  }
  return `${d} Z`;
}

function buildArcPath(
  pts: Array<{ x: number; y: number }>
): string {
  if (pts.length < 2) return '';
  let d = `M ${px(pts[0].x)} ${px(pts[0].y)}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const mx = (prev.x + curr.x) / 2;
    const my = (prev.y + curr.y) / 2;
    d += ` Q ${px(prev.x)} ${px(prev.y)}, ${px(mx)} ${px(my)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${px(last.x)} ${px(last.y)}`;
  return d;
}

function makePort(x: number, y: number, nx: number, ny: number): CellPanoramaPort {
  const len = Math.hypot(nx, ny) || 1;
  return {
    x: Number(px(x)),
    y: Number(px(y)),
    nx: Number(px(nx / len, 3)),
    ny: Number(px(ny / len, 3)),
  };
}

export function buildCellPanoramaGeometry(spec: CellPanoramaSpec = {}): CellPanoramaGeometryData {
  const width = spec.width ?? CELL_PANORAMA_DEFAULTS.width;
  const height = spec.height ?? CELL_PANORAMA_DEFAULTS.height;
  const state = spec.state ?? CELL_PANORAMA_DEFAULTS.state;
  const focusTarget = spec.focusTarget ?? CELL_PANORAMA_DEFAULTS.focusTarget;
  const progress = clamp(spec.progress ?? CELL_PANORAMA_DEFAULTS.progress, 0, 1);
  const idlePhase = spec.idlePhase ?? CELL_PANORAMA_DEFAULTS.idlePhase;

  const scaleX = width / CELL_PANORAMA_DEFAULTS.width;
  const scaleY = height / CELL_PANORAMA_DEFAULTS.height;
  const phase = idlePhase * Math.PI * 2;
  const rx = CELL_PANORAMA_DEFAULTS.rx;
  const ry = CELL_PANORAMA_DEFAULTS.ry;
  const thick = CELL_PANORAMA_DEFAULTS.membraneThickness;

  const samples = 48;
  const outerPts: CellMembranePoint[] = [];
  const innerPts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < samples; i++) {
    const theta = (i / samples) * Math.PI * 2;
    const p = sampleCellBoundary(theta, rx, ry, phase * 0.25);
    outerPts.push(p);
    innerPts.push({
      x: p.x - p.nx * thick,
      y: p.y - p.ny * thick,
    });
  }

  const outerPath = buildClosedSmoothPath(outerPts);
  const innerPath = buildClosedSmoothPath(innerPts);

  // Top-left cutaway inner highlight & specular gloss arc
  const glossPts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= 10; i++) {
    const theta = -Math.PI * 0.86 + (i / 10) * Math.PI * 0.42;
    const p = sampleCellBoundary(theta, rx - 5, ry - 5, phase * 0.25);
    glossPts.push({ x: p.x, y: p.y });
  }
  const glossPath = buildArcPath(glossPts);

  const rimPts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= 18; i++) {
    const theta = Math.PI * 0.12 + (i / 18) * Math.PI * 0.72;
    const p = sampleCellBoundary(theta, rx - thick * 0.5, ry - thick * 0.5, phase * 0.25);
    rimPts.push({ x: p.x, y: p.y });
  }
  const cutawayRimPath = buildArcPath(rimPts);

  // Microtubule radial tracks from centrosome
  const cs = CELL_PANORAMA_ORGANELLES.centrosome;
  const mtAngles = [-2.45, -1.78, -1.05, -0.35, 0.22, 0.88, 1.52, 2.28, 2.86];
  const flowT = (idlePhase + (state === 'cytosol-flow' ? progress : 0)) % 1;
  const microtubules = mtAngles.map((ang, idx) => {
    const pEdge = sampleCellBoundary(ang, rx - thick - 10, ry - thick - 10, phase * 0.25);
    const bend = (idx % 2 === 0 ? 1 : -1) * (16 + hash(idx, 7) * 14);
    const midX = (cs.cx + pEdge.x) * 0.5 - Math.sin(ang) * bend;
    const midY = (cs.cy + pEdge.y) * 0.5 + Math.cos(ang) * bend;
    const t = (flowT + idx * 0.17) % 1;
    const omt = 1 - t;
    const cargoX = omt * omt * cs.cx + 2 * omt * t * midX + t * t * pEdge.x;
    const cargoY = omt * omt * cs.cy + 2 * omt * t * midY + t * t * pEdge.y;
    return {
      d: `M ${px(cs.cx)} ${px(cs.cy)} Q ${px(midX)} ${px(midY)}, ${px(pEdge.x)} ${px(pEdge.y)}`,
      cargoX: Number(px(cargoX)),
      cargoY: Number(px(cargoY)),
      active: state === 'cytosol-flow' || idx % 3 === 0,
    };
  });

  // Nucleus double envelope with nuclear pore notches
  const nuc = CELL_PANORAMA_ORGANELLES.nucleus;
  const nucOuterPts: Array<{ x: number; y: number }> = [];
  const nucInnerPts: Array<{ x: number; y: number }> = [];
  const nucSamples = 36;
  for (let i = 0; i < nucSamples; i++) {
    const a = (i / nucSamples) * Math.PI * 2;
    const wobble = 1 + Math.sin(3 * a + phase * 0.4) * 0.018;
    nucOuterPts.push({
      x: nuc.cx + Math.cos(a) * nuc.r * wobble,
      y: nuc.cy + Math.sin(a) * (nuc.r * 0.94) * wobble,
    });
    nucInnerPts.push({
      x: nuc.cx + Math.cos(a) * (nuc.r - 7) * wobble,
      y: nuc.cy + Math.sin(a) * (nuc.r * 0.94 - 7) * wobble,
    });
  }
  const nuclearEnvelopeOuter = buildClosedSmoothPath(nucOuterPts);
  const nuclearEnvelopeInner = buildClosedSmoothPath(nucInnerPts);

  const poreAngles = [-2.5, -1.75, -0.95, 0.92, 1.85, 2.75];
  const nuclearPores = poreAngles.map((a) => ({
    x: Number(px(nuc.cx + Math.cos(a) * (nuc.r - 3.5))),
    y: Number(px(nuc.cy + Math.sin(a) * (nuc.r * 0.94 - 3.5))),
    angleDeg: Number(px((a * 180) / Math.PI)),
  }));

  // Perinuclear ER continuous with right arc of outer nuclear membrane
  const erCisternae: string[] = [];
  const erRibosomes: Array<{ x: number; y: number; r: number }> = [];
  const erBands = [
    { rIn: nuc.r + 3, rOut: nuc.r + 16, a0: -0.92, a1: 1.05 },
    { rIn: nuc.r + 22, rOut: nuc.r + 35, a0: -0.78, a1: 0.96 },
    { rIn: nuc.r + 41, rOut: nuc.r + 53, a0: -0.55, a1: 0.78 },
  ];
  erBands.forEach((b, bIdx) => {
    const steps = 14;
    const outerArc: Array<{ x: number; y: number }> = [];
    const innerArc: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = b.a0 + (b.a1 - b.a0) * t;
      const swell = Math.sin(t * Math.PI) * 3.5 + Math.sin(phase + bIdx * 1.1) * 0.8;
      const ox = nuc.cx + Math.cos(a) * (b.rOut + swell);
      const oy = nuc.cy + Math.sin(a) * (b.rOut * 0.96 + swell);
      const ix = nuc.cx + Math.cos(a) * b.rIn;
      const iy = nuc.cy + Math.sin(a) * (b.rIn * 0.96);
      outerArc.push({ x: ox, y: oy });
      innerArc.push({ x: ix, y: iy });
      if (i > 0 && i < steps && i % 2 === 1) {
        erRibosomes.push({
          x: Number(px(ox + Math.cos(a) * 2.8)),
          y: Number(px(oy + Math.sin(a) * 2.8)),
          r: 2.3,
        });
      }
    }
    const startOut = outerArc[0];
    const endOut = outerArc[outerArc.length - 1];
    const endIn = innerArc[innerArc.length - 1];
    const startIn = innerArc[0];
    let d = `M ${px(startOut.x)} ${px(startOut.y)}`;
    for (let i = 1; i < outerArc.length; i++) {
      d += ` L ${px(outerArc[i].x)} ${px(outerArc[i].y)}`;
    }
    const endMidX = (endOut.x + endIn.x) * 0.5 + Math.cos(b.a1 + 0.5) * 8;
    const endMidY = (endOut.y + endIn.y) * 0.5 + Math.sin(b.a1 + 0.5) * 8;
    d += ` Q ${px(endMidX)} ${px(endMidY)}, ${px(endIn.x)} ${px(endIn.y)}`;
    for (let i = innerArc.length - 2; i >= 0; i--) {
      d += ` L ${px(innerArc[i].x)} ${px(innerArc[i].y)}`;
    }
    const startMidX = (startOut.x + startIn.x) * 0.5 + Math.cos(b.a0 - 0.5) * 8;
    const startMidY = (startOut.y + startIn.y) * 0.5 + Math.sin(b.a0 - 0.5) * 8;
    d += ` Q ${px(startMidX)} ${px(startMidY)}, ${px(startOut.x)} ${px(startOut.y)} Z`;
    erCisternae.push(d);
  });

  // Arched Golgi apparatus (4 crescent cisternae with bulbous ends)
  const gCenter = CELL_PANORAMA_ORGANELLES.golgi;
  const golgiCisternae: string[] = [];
  for (let i = 0; i < 4; i++) {
    const offset = (i - 1.5) * 11;
    const span = 42 - Math.abs(i - 1.5) * 4;
    const arch = 14 + i * 2.2;
    const y0 = gCenter.cy + offset;
    const xL = gCenter.cx - span;
    const xR = gCenter.cx + span;
    const breath = Math.sin(phase + i * 0.7) * 0.8;
    const d = [
      `M ${px(xL)} ${px(y0 - 4.5)}`,
      `Q ${px(gCenter.cx)} ${px(y0 - arch + breath)}, ${px(xR)} ${px(y0 - 4.5)}`,
      `C ${px(xR + 9)} ${px(y0 - 6)}, ${px(xR + 9)} ${px(y0 + 7)}, ${px(xR)} ${px(y0 + 4.5)}`,
      `Q ${px(gCenter.cx)} ${px(y0 - arch + 8.5 + breath)}, ${px(xL)} ${px(y0 + 4.5)}`,
      `C ${px(xL - 9)} ${px(y0 + 7)}, ${px(xL - 9)} ${px(y0 - 6)}, ${px(xL)} ${px(y0 - 4.5)} Z`,
    ].join(' ');
    golgiCisternae.push(d);
  }
  const golgiVesicles = [
    { x: gCenter.cx + 46, y: gCenter.cy - 28, r: 5.5 },
    { x: gCenter.cx + 28, y: gCenter.cy - 42, r: 4.5 },
    { x: gCenter.cx - 46, y: gCenter.cy + 14, r: 4.8 },
  ];

  // Focus ring computation
  const focusProgress = state === 'focus-organelle' ? easeOutQuad(progress) : 0;
  const focusDimFactor = state === 'focus-organelle' ? focusProgress * 0.62 : 0;
  let focusRing: { cx: number; cy: number; rx: number; ry: number } | null = null;
  if (state === 'focus-organelle') {
    const map: Record<string, { cx: number; cy: number; rx: number; ry: number }> = {
      nucleus: { cx: nuc.cx, cy: nuc.cy, rx: 74, ry: 70 },
      er: { cx: 14, cy: 10, rx: 46, ry: 72 },
      golgi: { cx: gCenter.cx, cy: gCenter.cy - 4, rx: 64, ry: 44 },
      mito: { cx: 104, cy: 58, rx: 56, ry: 34 },
      lyso: { cx: -148, cy: -66, rx: 32, ry: 32 },
      pm: { cx: 0, cy: 0, rx: rx + 10, ry: ry + 10 },
    };
    focusRing = map[focusTarget] ?? map.nucleus;
  }

  // Ports
  const pTop = sampleCellBoundary(-Math.PI / 2, rx, ry, phase * 0.25);
  const pRight = sampleCellBoundary(0, rx, ry, phase * 0.25);
  const pBottom = sampleCellBoundary(Math.PI / 2, rx, ry, phase * 0.25);
  const pLeft = sampleCellBoundary(Math.PI, rx, ry, phase * 0.25);

  const ports: CellPanoramaPortMap = {
    nucleusCenter: makePort(nuc.cx, nuc.cy, 0, -1),
    erCenter: makePort(14, 10, 1, 0),
    golgiCenter: makePort(gCenter.cx, gCenter.cy - 4, 0, -1),
    mitoPrimary: makePort(104, 58, 0.4, 0.9),
    mitoSecondary: makePort(-126, 76, -0.4, 0.9),
    lysoPrimary: makePort(-148, -66, -0.7, -0.7),
    pmOuterTop: makePort(pTop.x, pTop.y, pTop.nx, pTop.ny),
    pmInnerTop: makePort(pTop.x - pTop.nx * thick, pTop.y - pTop.ny * thick, -pTop.nx, -pTop.ny),
    pmOuterRight: makePort(pRight.x, pRight.y, pRight.nx, pRight.ny),
    pmInnerRight: makePort(pRight.x - pRight.nx * thick, pRight.y - pRight.ny * thick, -pRight.nx, -pRight.ny),
    pmOuterBottom: makePort(pBottom.x, pBottom.y, pBottom.nx, pBottom.ny),
    pmInnerBottom: makePort(pBottom.x - pBottom.nx * thick, pBottom.y - pBottom.ny * thick, -pBottom.nx, -pBottom.ny),
    pmOuterLeft: makePort(pLeft.x, pLeft.y, pLeft.nx, pLeft.ny),
    pmInnerLeft: makePort(pLeft.x - pLeft.nx * thick, pLeft.y - pLeft.ny * thick, -pLeft.nx, -pLeft.ny),
  };

  return {
    scaleX,
    scaleY,
    outerPath,
    innerPath,
    cutawayRimPath,
    glossPath,
    microtubules,
    nuclearEnvelopeOuter,
    nuclearEnvelopeInner,
    nuclearPores,
    erCisternae,
    erRibosomes,
    golgiCisternae,
    golgiVesicles,
    focusRing,
    focusDimFactor,
    ports,
  };
}

export function getCellPanoramaPorts(spec: CellPanoramaSpec = {}): CellPanoramaPortMap {
  const geo = buildCellPanoramaGeometry(spec);
  const { scaleX, scaleY } = geo;
  if (scaleX === 1 && scaleY === 1) return geo.ports;
  const scaled = {} as CellPanoramaPortMap;
  (Object.keys(geo.ports) as Array<keyof CellPanoramaPortMap>).forEach((k) => {
    const p = geo.ports[k];
    scaled[k] = {
      x: Number(px(p.x * scaleX)),
      y: Number(px(p.y * scaleY)),
      nx: p.nx,
      ny: p.ny,
    };
  });
  return scaled;
}
