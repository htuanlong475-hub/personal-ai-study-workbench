import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import { ngon, pointsToPath } from '../../../lib/geometry';
import {
  NUCLEOTIDE_ENERGY_CONFIG,
  type NucleotideEnergyState,
  type NucleotideKind,
} from './nucleotideEnergyConfig';

export type PhosphateNode = {
  id: 'alpha' | 'beta' | 'gamma';
  symbol: string;
  cx: number;
  cy: number;
  r: number;
  detached: boolean;
};

export type NucleotideEnergyGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  baseCenter: { x: number; y: number };
  basePath: string;
  baseLetter: string;
  sugarCenter: { x: number; y: number };
  sugarPath: string;
  baseToSugarPath: string;
  sugarToAlphaPath: string;
  alphaToBetaPath: string;
  betaToGammaPath: string;
  phosphates: PhosphateNode[];
  burstCenter: { x: number; y: number };
  burstRays: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  burstAlpha: number;
  badgeText: string;
  badgeCenter: { x: number; y: number };
  piLabelPos: { x: number; y: number } | null;
};

function buildZigZagBond(x1: number, y1: number, x2: number, y2: number, amp = 10): string {
  const dx = x2 - x1;
  const steps = 4;
  let d = `M ${px(x1)} ${px(y1)}`;
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const x = x1 + dx * t;
    const y = y1 + (i % 2 === 1 ? -amp : amp);
    d += ` L ${px(x)} ${px(y)}`;
  }
  d += ` L ${px(x2)} ${px(y2)}`;
  return d;
}

export function computeNucleotideEnergyGeometry(input: {
  width: number;
  height: number;
  kind: NucleotideKind;
  state: NucleotideEnergyState;
  progress: number;
}): NucleotideEnergyGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp(input.progress, 0, 1);

  const baseR = NUCLEOTIDE_ENERGY_CONFIG.BASE_RADIUS;
  const sugarR = NUCLEOTIDE_ENERGY_CONFIG.SUGAR_RADIUS;
  const pR = NUCLEOTIDE_ENERGY_CONFIG.PHOSPHATE_RADIUS;
  const pGap = NUCLEOTIDE_ENERGY_CONFIG.PHOSPHATE_GAP;

  const baseCenter = { x: cx - 220, y: cy };
  const sugarCenter = { x: cx - 80, y: cy };
  const alphaX = cx + 52;
  const betaX = alphaX + pGap;

  const splitT =
    input.state === 'diphosphate-pi'
      ? 1
      : input.state === 'hydrolyzing'
      ? easeInOutQuad(p)
      : 0;

  const gammaX = betaX + pGap + lerp(0, NUCLEOTIDE_ENERGY_CONFIG.HYDROLYSIS_SHIFT_X, splitT);
  const gammaY = cy - lerp(0, 18, splitT);

  const basePath = pointsToPath(ngon(baseCenter.x, baseCenter.y, baseR, 6, Math.PI / 6), true);
  const sugarPath = pointsToPath(ngon(sugarCenter.x, sugarCenter.y, sugarR, 5, -Math.PI / 2), true);

  const baseToSugarPath = `M ${px(baseCenter.x + baseR * 0.85)} ${px(cy)} L ${px(sugarCenter.x - sugarR * 0.82)} ${px(cy)}`;
  const sugarToAlphaPath = `M ${px(sugarCenter.x + sugarR * 0.82)} ${px(cy)} L ${px(alphaX - pR)} ${px(cy)}`;
  const alphaToBetaPath = buildZigZagBond(alphaX + pR, cy, betaX - pR, cy, 10);
  const betaToGammaPath = buildZigZagBond(betaX + pR, cy, gammaX - pR, gammaY, 12);

  const burstCenter = { x: (betaX + pR + (gammaX - pR)) * 0.5, y: cy - 4 };
  const burstAlpha =
    input.state === 'hydrolyzing'
      ? Math.sin(p * Math.PI) * 0.95 + 0.15
      : input.state === 'diphosphate-pi'
      ? 0
      : 0;

  const burstRays: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const rayCount = 8;
  for (let i = 0; i < rayCount; i += 1) {
    const a = (i / rayCount) * Math.PI * 2;
    const r0 = 16;
    const r1 = lerp(24, 52, splitT);
    burstRays.push({
      x1: burstCenter.x + Math.cos(a) * r0,
      y1: burstCenter.y + Math.sin(a) * r0,
      x2: burstCenter.x + Math.cos(a) * r1,
      y2: burstCenter.y + Math.sin(a) * r1,
    });
  }

  const isDiphosphate = input.state === 'diphosphate-pi' || (input.state === 'hydrolyzing' && p > 0.72);
  const badgeText = isDiphosphate
    ? input.kind === 'GTP'
      ? 'GDP'
      : 'ADP'
    : input.kind;

  const phosphates: PhosphateNode[] = [
    { id: 'alpha', symbol: 'Pα', cx: alphaX, cy, r: pR, detached: false },
    { id: 'beta', symbol: 'Pβ', cx: betaX, cy, r: pR, detached: false },
    {
      id: 'gamma',
      symbol: isDiphosphate ? 'Pi' : 'Pγ',
      cx: gammaX,
      cy: gammaY,
      r: pR,
      detached: splitT > 0.25,
    },
  ];

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    baseCenter,
    basePath,
    baseLetter: input.kind === 'GTP' ? 'G' : 'A',
    sugarCenter,
    sugarPath,
    baseToSugarPath,
    sugarToAlphaPath,
    alphaToBetaPath,
    betaToGammaPath,
    phosphates,
    burstCenter,
    burstRays,
    burstAlpha: clamp(burstAlpha, 0, 1),
    badgeText,
    badgeCenter: { x: baseCenter.x + 70, y: cy + 106 },
    piLabelPos: splitT > 0.5 ? { x: gammaX, y: cy + 106 } : null,
  };
}
