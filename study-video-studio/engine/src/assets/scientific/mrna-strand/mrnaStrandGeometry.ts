import { clamp, px } from '../../../lib/anim';
import {
  MRNA_STRAND_CONFIG,
  STOP_CODONS,
  type MrnaSlotKindFilter,
  type MrnaStrandState,
} from './mrnaStrandConfig';

export type CodonKind = 'sd' | 'start' | 'stop' | 'normal';

export type CodonSlotGeometry = {
  index: number;
  label: string;
  kind: CodonKind;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  teethX: number[];
  teethTopY: number;
  teethBotY: number;
  isHighlighted: boolean;
};

export type MrnaStrandGeometry = {
  viewBox: string;
  backboneY: number;
  startX: number;
  endX: number;
  backbonePath: string;
  arrowPath: string;
  fivePrimePos: { x: number; y: number };
  threePrimePos: { x: number; y: number };
  slots: CodonSlotGeometry[];
};

function classifyCodon(raw: string): CodonKind {
  const upper = raw.trim().toUpperCase();
  if (upper === 'SD' || upper === 'AGGAGG') return 'sd';
  if (upper === 'AUG') return 'start';
  if (STOP_CODONS.has(upper)) return 'stop';
  return 'normal';
}

export function computeMrnaStrandGeometry(input: {
  width: number;
  height: number;
  state: MrnaStrandState;
  progress: number;
  codons: string[];
  highlightedIndex: number;
  highlightedSlots?: MrnaSlotKindFilter[];
}): MrnaStrandGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const codons = input.codons.length > 0 ? input.codons : [...MRNA_STRAND_CONFIG.DEFAULT_CODONS];
  const count = codons.length;

  const slotW = MRNA_STRAND_CONFIG.CODON_W;
  const gap = MRNA_STRAND_CONFIG.CODON_GAP;
  const totalSlotsW = count * slotW + Math.max(0, count - 1) * gap;
  const maxSpan = width * 0.74;
  const fitScale = totalSlotsW > maxSpan ? maxSpan / totalSlotsW : 1;

  const effW = slotW * fitScale;
  const effGap = gap * fitScale;
  const effTotalW = count * effW + Math.max(0, count - 1) * effGap;

  const cx = width * 0.5;
  const backboneY = height * 0.5 + MRNA_STRAND_CONFIG.BACKBONE_Y_OFFSET;
  const leftEdge = cx - effTotalW * 0.5;
  const padX = 96 * fitScale;
  const startX = leftEdge - padX;
  const endX = leftEdge + effTotalW + padX;

  const backbonePath = `M ${px(startX)} ${px(backboneY)} L ${px(endX)} ${px(backboneY)}`;
  const arrowTipX = endX + 26 * fitScale;
  const arrowPath = `M ${px(endX - 6 * fitScale)} ${px(backboneY - 16 * fitScale)} L ${px(arrowTipX)} ${px(backboneY)} L ${px(endX - 6 * fitScale)} ${px(backboneY + 16 * fitScale)} Z`;

  const p = clamp(input.progress, 0, 1);
  const activeGate = p > 0 || input.state !== 'idle';

  const sdIdx = codons.findIndex((c) => classifyCodon(c) === 'sd');
  const stopIdx = codons.findIndex((c) => classifyCodon(c) === 'stop');

  const slots: CodonSlotGeometry[] = codons.map((raw, index) => {
    const kind = classifyCodon(raw);
    const x = leftEdge + index * (effW + effGap);
    const toothSpan = effW * 0.66;
    const toothStart = x + (effW - toothSpan) * 0.5;
    const teethX = [toothStart, toothStart + toothSpan * 0.5, toothStart + toothSpan];
    const teethBotY = backboneY - 6;
    const teethTopY = backboneY - MRNA_STRAND_CONFIG.BASE_TOOTH_H * fitScale;

    let isHighlighted = false;
    if (input.highlightedSlots && input.highlightedSlots.length > 0) {
      if (kind !== 'normal' && input.highlightedSlots.includes(kind)) {
        isHighlighted = true;
      }
    } else if (activeGate) {
      if (input.state === 'codon-highlighted' && index === input.highlightedIndex) {
        isHighlighted = true;
      } else if (input.state === 'sd-highlighted' && (index === sdIdx || (sdIdx < 0 && index === 0))) {
        isHighlighted = true;
      } else if (
        input.state === 'stop-highlighted' &&
        (index === stopIdx || (stopIdx < 0 && index === count - 1))
      ) {
        isHighlighted = true;
      }
    }

    return {
      index,
      label: raw.toUpperCase(),
      kind,
      x,
      y: backboneY + 18,
      w: effW,
      h: MRNA_STRAND_CONFIG.CARD_H * fitScale,
      cx: x + effW * 0.5,
      teethX,
      teethTopY,
      teethBotY,
      isHighlighted,
    };
  });

  return {
    viewBox: `0 0 ${width} ${height}`,
    backboneY,
    startX,
    endX,
    backbonePath,
    arrowPath,
    fivePrimePos: { x: startX - 54 * fitScale, y: backboneY },
    threePrimePos: { x: arrowTipX + 46 * fitScale, y: backboneY },
    slots,
  };
}
