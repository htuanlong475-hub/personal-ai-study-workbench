import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import {
  SNARE_PAIR_CONFIG,
  type SnarePairState,
} from './snarePairConfig';

export type SnarePairGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  vesicleY: number;
  targetY: number;
  vesicleArcPath: string;
  targetBarY: number;
  vSnarePath: string;
  tSnarePathA: string;
  tSnarePathB: string;
  zipClasps: Array<{ x: number; y: number }>;
  zipProgress: number;
};

function buildCoilPath(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  amp: number,
  turns: number
): string {
  const steps = 28;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = lerp(x0, x1, t) + Math.sin(t * Math.PI * 2 * turns) * amp;
    const y = lerp(y0, y1, t);
    pts.push(`${i === 0 ? 'M' : 'L'} ${px(x)} ${px(y)}`);
  }
  return pts.join(' ');
}

export function computeSnarePairGeometry(input: {
  width: number;
  height: number;
  state: SnarePairState;
  progress: number;
}): SnarePairGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp(input.progress, 0, 1);
  const easeP = easeInOutQuad(p);

  const gap =
    input.state === 'separated'
      ? SNARE_PAIR_CONFIG.SEPARATED_GAP
      : input.state === 'tethered'
      ? lerp(SNARE_PAIR_CONFIG.SEPARATED_GAP, SNARE_PAIR_CONFIG.TETHERED_GAP, easeP)
      : input.state === 'zipped'
      ? lerp(SNARE_PAIR_CONFIG.TETHERED_GAP, SNARE_PAIR_CONFIG.ZIPPED_GAP, easeP)
      : SNARE_PAIR_CONFIG.TETHERED_GAP;

  const halfGap = gap * 0.5;
  const vesicleY = cy - halfGap - 110;
  const targetBarY = cy + halfGap + 110;

  const vesicleArcPath = `M ${px(cx - 260)} ${px(vesicleY - 68)} Q ${px(cx)} ${px(vesicleY + 62)} ${px(cx + 260)} ${px(vesicleY - 68)}`;

  const zipProgress =
    input.state === 'zipped' ? lerp(0.35, 1, easeP) : input.state === 'tethered' ? 0.15 : 0;

  const vBaseY = vesicleY - 4;
  const tBaseY = targetBarY;
  const vTipX = lerp(cx - 56, cx + 6, zipProgress);
  const vTipY = lerp(vBaseY + 128, cy + 28, zipProgress);
  const tTipXA = lerp(cx + 48, cx - 8, zipProgress);
  const tTipYA = lerp(tBaseY - 128, cy - 28, zipProgress);
  const tTipXB = lerp(cx + 88, cx + 28, zipProgress);
  const tTipYB = lerp(tBaseY - 118, cy - 22, zipProgress);

  const vSnarePath = buildCoilPath(cx - 56, vBaseY, vTipX, vTipY, 16, 3);
  const tSnarePathA = buildCoilPath(cx + 48, tBaseY, tTipXA, tTipYA, -16, 3);
  const tSnarePathB = buildCoilPath(cx + 88, tBaseY, tTipXB, tTipYB, 14, 2.5);

  const zipClasps = [-32, 0, 32].map((dx, i) => ({
    x: cx + dx,
    y: cy + (i % 2 === 0 ? -12 : 12),
  }));

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    vesicleY,
    targetY: targetBarY,
    vesicleArcPath,
    targetBarY,
    vSnarePath,
    tSnarePathA,
    tSnarePathB,
    zipClasps,
    zipProgress,
  };
}
