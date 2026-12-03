import { clamp, easeInOutQuad, px } from '../../../lib/anim';
import {
  MITOCHONDRION_DEFAULTS,
  type MitochondrionPort,
  type MitochondrionPortMap,
  type MitochondrionSpec,
} from './mitochondrionConfig';

export interface MitochondrionGeometryData {
  scaleX: number;
  scaleY: number;
  pinch: number;
  outerPath: string;
  imsPath: string;
  cristaePath: string;
  glossPath: string;
  fissionRingPath: string;
  atpSynthases: Array<{ x: number; y: number; dx: number; dy: number; glow: number }>;
  respiringNodes: Array<{ x: number; y: number; r: number; intensity: number }>;
  mtDnaCenter: { x: number; y: number };
  ports: MitochondrionPortMap;
}

function makePort(x: number, y: number, nx: number, ny: number): MitochondrionPort {
  const len = Math.hypot(nx, ny) || 1;
  return {
    x: Number(px(x)),
    y: Number(px(y)),
    nx: Number(px(nx / len, 3)),
    ny: Number(px(ny / len, 3)),
  };
}

/**
 * Generates a kidney-bean capsule contour with optional central fission waist pinch.
 */
function buildBeanPath(rx: number, ry: number, pinchPx: number, beanBend: number): string {
  const topMidY = -ry + pinchPx - beanBend;
  const botMidY = ry - pinchPx - beanBend * 0.45;
  return [
    `M ${px(-rx)} ${px(0)}`,
    `C ${px(-rx)} ${px(-ry * 0.96)}, ${px(-rx * 0.42)} ${px(-ry - beanBend * 0.5)}, ${px(0)} ${px(topMidY)}`,
    `C ${px(rx * 0.42)} ${px(-ry - beanBend * 0.5)}, ${px(rx)} ${px(-ry * 0.96)}, ${px(rx)} ${px(0)}`,
    `C ${px(rx)} ${px(ry * 0.96)}, ${px(rx * 0.42)} ${px(ry + beanBend * 0.2)}, ${px(0)} ${px(botMidY)}`,
    `C ${px(-rx * 0.42)} ${px(ry + beanBend * 0.2)}, ${px(-rx)} ${px(ry * 0.96)}, ${px(-rx)} ${px(0)} Z`,
  ].join(' ');
}

/**
 * Builds one continuous, deeply folded lamellar inner membrane (Cristae) path
 * with rounded crista junctions—never disconnected bars.
 */
function buildContinuousCristaePath(
  rx: number,
  ry: number,
  pinchPx: number,
  phase: number,
  isCutaway: boolean
): {
  path: string;
  crests: Array<{ x: number; y: number; dir: number }>;
} {
  const topY = -ry + 6;
  const botY = ry - 6;
  const w = rx - 14;
  const breath = Math.sin(phase) * 2.2;

  const topFolds = isCutaway
    ? [
        { x: -102, depth: 36 + breath },
        { x: -34, depth: 44 - pinchPx * 0.55 - breath },
        { x: 38, depth: 42 - pinchPx * 0.55 + breath },
        { x: 102, depth: 32 - breath },
      ]
    : [
        { x: -86, depth: 34 },
        { x: 0, depth: 40 - pinchPx * 0.6 },
        { x: 86, depth: 34 },
      ];

  const botFolds = isCutaway
    ? [
        { x: 70, depth: 36 + breath },
        { x: 2, depth: 42 - pinchPx * 0.55 - breath },
        { x: -68, depth: 38 + breath },
      ]
    : [
        { x: 46, depth: 36 },
        { x: -46, depth: 36 },
      ];

  const neck = 9.5;
  const tipR = 8.5;
  const parts: string[] = [];
  const crests: Array<{ x: number; y: number; dir: number }> = [];

  // Start at left inner pole
  parts.push(`M ${px(-w)} ${px(0)}`);
  parts.push(`C ${px(-w)} ${px(topY * 0.92)}, ${px(-w * 0.72)} ${px(topY)}, ${px(topFolds[0].x - neck - 8)} ${px(topY)}`);

  // Top cristae invaginations (left -> right)
  for (const f of topFolds) {
    const baseY = topY + (Math.abs(f.x) < 48 ? pinchPx * 0.45 : 0);
    const tipY = baseY + f.depth;
    parts.push(`L ${px(f.x - neck)} ${px(baseY)}`);
    parts.push(`Q ${px(f.x - neck + 2)} ${px(baseY + 8)}, ${px(f.x - tipR)} ${px(tipY - 8)}`);
    parts.push(`C ${px(f.x - tipR)} ${px(tipY + 5)}, ${px(f.x + tipR)} ${px(tipY + 5)}, ${px(f.x + tipR)} ${px(tipY - 8)}`);
    parts.push(`Q ${px(f.x + neck - 2)} ${px(baseY + 8)}, ${px(f.x + neck)} ${px(baseY)}`);
    crests.push({ x: f.x, y: tipY, dir: 1 });
  }

  // Right inner pole
  parts.push(`C ${px(w * 0.78)} ${px(topY)}, ${px(w)} ${px(topY * 0.92)}, ${px(w)} ${px(0)}`);
  parts.push(`C ${px(w)} ${px(botY * 0.92)}, ${px(w * 0.74)} ${px(botY)}, ${px(botFolds[0].x + neck + 8)} ${px(botY)}`);

  // Bottom cristae invaginations (right -> left)
  for (const f of botFolds) {
    const baseY = botY - (Math.abs(f.x) < 48 ? pinchPx * 0.45 : 0);
    const tipY = baseY - f.depth;
    parts.push(`L ${px(f.x + neck)} ${px(baseY)}`);
    parts.push(`Q ${px(f.x + neck - 2)} ${px(baseY - 8)}, ${px(f.x + tipR)} ${px(tipY + 8)}`);
    parts.push(`C ${px(f.x + tipR)} ${px(tipY - 5)}, ${px(f.x - tipR)} ${px(tipY - 5)}, ${px(f.x - tipR)} ${px(tipY + 8)}`);
    parts.push(`Q ${px(f.x - neck + 2)} ${px(baseY - 8)}, ${px(f.x - neck)} ${px(baseY)}`);
    crests.push({ x: f.x, y: tipY, dir: -1 });
  }

  // Return to left inner pole
  parts.push(`C ${px(-w * 0.76)} ${px(botY)}, ${px(-w)} ${px(botY * 0.92)}, ${px(-w)} ${px(0)} Z`);
  return { path: parts.join(' '), crests };
}

export function buildMitochondrionGeometry(spec: MitochondrionSpec = {}): MitochondrionGeometryData {
  const width = spec.width ?? MITOCHONDRION_DEFAULTS.width;
  const height = spec.height ?? MITOCHONDRION_DEFAULTS.height;
  const viewMode = spec.viewMode ?? MITOCHONDRION_DEFAULTS.viewMode;
  const state = spec.state ?? MITOCHONDRION_DEFAULTS.state;
  const progress = clamp(spec.progress ?? MITOCHONDRION_DEFAULTS.progress, 0, 1);
  const idlePhase = spec.idlePhase ?? MITOCHONDRION_DEFAULTS.idlePhase;

  const scaleX = width / MITOCHONDRION_DEFAULTS.width;
  const scaleY = height / MITOCHONDRION_DEFAULTS.height;
  const phase = idlePhase * Math.PI * 2;
  const isCutaway = viewMode === 'cutaway';

  const pinch = state === 'fission' ? easeInOutQuad(progress) : 0;
  const pinchPx = pinch * 36;
  const rx = 186;
  const ry = 88;

  const outerPath = buildBeanPath(rx, ry, pinchPx, 9);
  const imsPath = buildBeanPath(rx - 13, ry - 12, pinchPx * 0.82, 8);
  const cristae = buildContinuousCristaePath(rx - 17, ry - 15, pinchPx * 0.75, phase, isCutaway);

  const glossPath = `M ${px(-138)} ${px(-54)} Q ${px(-46)} ${px(-88)}, ${px(72)} ${px(-74)}`;
  const ringY = ry - pinchPx + 10;
  const fissionRingPath = `M ${px(-10)} ${px(-ringY)} C ${px(14)} ${px(-ringY * 0.4)}, ${px(14)} ${px(ringY * 0.4)}, ${px(-10)} ${px(ringY)}`;

  // ATP synthase F0F1 stalks along cristae crests
  const atpSynthases = cristae.crests.map((c, idx) => {
    const wave = 0.5 + 0.5 * Math.sin(phase * 2 - idx * 1.1 + progress * Math.PI * 2);
    return {
      x: Number(px(c.x)),
      y: Number(px(c.y)),
      dx: 0,
      dy: c.dir * 10,
      glow: state === 'respiring' || state === 'high-potential' ? wave : 0.2,
    };
  });

  // Respiring energy pulses moving along crests
  const respiringNodes = cristae.crests.map((c, idx) => {
    const pulse = 0.5 + 0.5 * Math.sin(phase * 2 + progress * Math.PI * 4 - idx * 0.9);
    return {
      x: Number(px(c.x)),
      y: Number(px(c.y - c.dir * 8)),
      r: Number(px(4 + pulse * 4.5)),
      intensity: state === 'respiring' ? 0.45 + pulse * 0.55 : state === 'high-potential' ? 0.85 : 0,
    };
  });

  const c1 = cristae.crests[0] ?? { x: -86, y: -24, dir: 1 };
  const c2 = cristae.crests[1] ?? { x: 0, y: -20, dir: 1 };
  const c3 = cristae.crests[2] ?? { x: 86, y: -24, dir: 1 };
  const atpTarget = cristae.crests[cristae.crests.length - 1] ?? { x: -46, y: 20, dir: -1 };

  const ports: MitochondrionPortMap = {
    outerTop: makePort(0, -ry + pinchPx - 9, 0, -1),
    imsLeft: makePort(-rx + 10, 0, -1, 0),
    cristaCrest1: makePort(c1.x, c1.y, 0, c1.dir),
    cristaCrest2: makePort(c2.x, c2.y, 0, c2.dir),
    cristaCrest3: makePort(c3.x, c3.y, 0, c3.dir),
    atpSynthasePort: makePort(atpTarget.x, atpTarget.y + atpTarget.dir * 10, 0, atpTarget.dir),
    matrixCenter: makePort(0, 4, 0, 1),
  };

  return {
    scaleX,
    scaleY,
    pinch,
    outerPath,
    imsPath,
    cristaePath: cristae.path,
    glossPath,
    fissionRingPath,
    atpSynthases,
    respiringNodes,
    mtDnaCenter: { x: -128, y: 12 },
    ports,
  };
}

export function getMitochondrionPorts(spec: MitochondrionSpec = {}): MitochondrionPortMap {
  const geo = buildMitochondrionGeometry(spec);
  const { scaleX, scaleY } = geo;
  if (scaleX === 1 && scaleY === 1) return geo.ports;
  const scaled = {} as MitochondrionPortMap;
  (Object.keys(geo.ports) as Array<keyof MitochondrionPortMap>).forEach((k) => {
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
