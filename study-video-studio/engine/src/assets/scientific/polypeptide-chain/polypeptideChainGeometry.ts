import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import {
  POLYPEPTIDE_CHAIN_CONFIG,
  type PolypeptideChainState,
  type PolypeptideConformation,
  type PolypeptideOrientation,
} from './polypeptideChainConfig';

export type ResidueBeadGeometry = {
  index: number;
  cx: number;
  cy: number;
  r: number;
  scale: number;
  isFMet: boolean;
  isCTerm: boolean;
};

export type PolypeptideChainGeometry = {
  viewBox: string;
  fitScale: number;
  beads: ResidueBeadGeometry[];
  backbonePath: string;
  backboneSegments: string[];
  nTermPos: { x: number; y: number };
  cTermPos: { x: number; y: number };
  releaseArcPath: string;
  cleavePos: { x: number; y: number } | null;
  effectiveCleaveIndex: number | null;
};

function buildSegmentPath(items: ResidueBeadGeometry[]): string {
  if (items.length === 0) return '';
  return [
    `M ${px(items[0].cx)} ${px(items[0].cy)}`,
    ...items.slice(1).map((b) => `L ${px(b.cx)} ${px(b.cy)}`),
  ].join(' ');
}

export function computePolypeptideChainGeometry(input: {
  width: number;
  height: number;
  state: PolypeptideChainState;
  progress: number;
  length: number;
  hasFMet: boolean;
  orientation: PolypeptideOrientation;
  conformation?: PolypeptideConformation;
  cleaveAtIndex?: number;
}): PolypeptideChainGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp(input.progress, 0, 1);
  const conformation = input.conformation ?? 'linear';

  const count = clamp(
    Math.round(input.length),
    POLYPEPTIDE_CHAIN_CONFIG.MIN_LENGTH,
    POLYPEPTIDE_CHAIN_CONFIG.MAX_LENGTH
  );

  const step = POLYPEPTIDE_CHAIN_CONFIG.BEAD_STEP;
  const baseR = POLYPEPTIDE_CHAIN_CONFIG.BEAD_RADIUS;
  const waveAmp =
    input.state === 'released'
      ? lerp(
          POLYPEPTIDE_CHAIN_CONFIG.WAVE_AMPLITUDE,
          POLYPEPTIDE_CHAIN_CONFIG.WAVE_AMPLITUDE * 1.45,
          easeInOutQuad(p)
        )
      : POLYPEPTIDE_CHAIN_CONFIG.WAVE_AMPLITUDE;

  const span = (count - 1) * step;
  const maxAllowedSpan = (input.orientation === 'horizontal' ? width : height) * 0.68;
  const fitScale = span > maxAllowedSpan && span > 0 ? maxAllowedSpan / span : 1;
  const effStep = step * fitScale;
  const effR = baseR * fitScale;
  const effAmp = waveAmp * fitScale;
  const effSpan = (count - 1) * effStep;

  const transferShift = input.state === 'transferring' ? lerp(0, 72 * fitScale, easeInOutQuad(p)) : 0;
  const releaseLift = input.state === 'released' ? lerp(0, 48 * fitScale, easeInOutQuad(p)) : 0;

  const rawCleaveIdx =
    input.cleaveAtIndex !== undefined
      ? clamp(Math.round(input.cleaveAtIndex), 0, Math.max(0, count - 2))
      : input.state === 'cleaved' && count >= 2
      ? Math.max(0, Math.floor(count / 2) - 1)
      : null;
  const effectiveCleaveIndex = count >= 2 ? rawCleaveIdx : null;
  const cleaveGap =
    input.state === 'cleaved' && effectiveCleaveIndex !== null
      ? lerp(26, 98, easeInOutQuad(p)) * fitScale
      : 0;

  const misfoldK = conformation === 'misfolded' ? lerp(0.6, 1, easeInOutQuad(p)) : 0;

  const beads: ResidueBeadGeometry[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = count > 1 ? i / (count - 1) : 0;
    const isLast = i === count - 1;
    const growScale = input.state === 'growing' && isLast ? lerp(0.35, 1, easeInOutQuad(p)) : 1;

    const linearWave = Math.sin(i * 1.15) * effAmp;
    const misfoldWave =
      (Math.sin(i * 2.4 + 0.5) * 2.1 + Math.cos(i * 1.65) * 0.75) * effAmp;
    const wave = lerp(linearWave, misfoldWave, misfoldK);

    const axisCompress = lerp(1, 0.76, misfoldK);
    const axisJitter = Math.sin(i * 2.15 + 1.1) * 14 * fitScale * misfoldK;
    const cleaveOffset =
      effectiveCleaveIndex !== null && cleaveGap > 0
        ? i <= effectiveCleaveIndex
          ? -cleaveGap * 0.5
          : cleaveGap * 0.5
        : 0;

    let bx = cx;
    let by = cy;
    if (input.orientation === 'vertical') {
      bx = cx + wave + transferShift * (1 - t * 0.35);
      by = cy + (-effSpan * 0.5 + i * effStep) * axisCompress + axisJitter - releaseLift + cleaveOffset;
    } else {
      bx = cx + (-effSpan * 0.5 + i * effStep) * axisCompress + axisJitter + transferShift + cleaveOffset;
      by = cy + wave - releaseLift;
    }

    beads.push({
      index: i,
      cx: bx,
      cy: by,
      r: effR * growScale,
      scale: growScale,
      isFMet: input.hasFMet && i === 0,
      isCTerm: isLast,
    });
  }

  const backbonePath = buildSegmentPath(beads);
  const backboneSegments =
    input.state === 'cleaved' && effectiveCleaveIndex !== null
      ? [
          buildSegmentPath(beads.slice(0, effectiveCleaveIndex + 1)),
          buildSegmentPath(beads.slice(effectiveCleaveIndex + 1)),
        ].filter(Boolean)
      : backbonePath
      ? [backbonePath]
      : [];

  let cleavePos: { x: number; y: number } | null = null;
  if (effectiveCleaveIndex !== null && effectiveCleaveIndex < beads.length - 1) {
    const b1 = beads[effectiveCleaveIndex];
    const b2 = beads[effectiveCleaveIndex + 1];
    cleavePos = { x: (b1.cx + b2.cx) * 0.5, y: (b1.cy + b2.cy) * 0.5 };
  }

  const first = beads[0] ?? { cx, cy, r: effR };
  const last = beads[beads.length - 1] ?? { cx, cy, r: effR };

  const nTermPos =
    input.orientation === 'vertical'
      ? { x: first.cx, y: first.cy - effR - 42 * fitScale }
      : { x: first.cx - effR - 54 * fitScale, y: first.cy };

  const cTermPos =
    input.orientation === 'vertical'
      ? { x: last.cx, y: last.cy + effR + 42 * fitScale }
      : { x: last.cx + effR + 54 * fitScale, y: last.cy };

  const releaseArcPath =
    input.orientation === 'vertical'
      ? `M ${px(last.cx - 34 * fitScale)} ${px(last.cy + effR + 14 * fitScale)} Q ${px(last.cx)} ${px(last.cy + effR + 30 * fitScale)} ${px(last.cx + 34 * fitScale)} ${px(last.cy + effR + 14 * fitScale)}`
      : `M ${px(last.cx + effR + 14 * fitScale)} ${px(last.cy - 34 * fitScale)} Q ${px(last.cx + effR + 30 * fitScale)} ${px(last.cy)} ${px(last.cx + effR + 14 * fitScale)} ${px(last.cy + 34 * fitScale)}`;

  return {
    viewBox: `0 0 ${width} ${height}`,
    fitScale,
    beads,
    backbonePath,
    backboneSegments,
    nTermPos,
    cTermPos,
    releaseArcPath,
    cleavePos,
    effectiveCleaveIndex,
  };
}
