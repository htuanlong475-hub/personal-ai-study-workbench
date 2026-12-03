import { clamp, easeInOutQuad, lerp, polar, px } from '../../../lib/anim';
import {
  TRANSPORT_VESICLE_CONFIG,
  type TransportVesicleState,
  type VesicleCoatType,
} from './transportVesicleConfig';

export type VesicleCoatSegment = {
  index: number;
  angle: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  nx: number;
  ny: number;
  nodeX: number;
  nodeY: number;
};

export type VesicleCargoItem = {
  index: number;
  x: number;
  y: number;
  r: number;
  kind: 'circle' | 'triangle' | 'square';
};

export type TransportVesicleGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  outerR: number;
  innerR: number;
  coatSegments: VesicleCoatSegment[];
  coatOpacity: number;
  ribosomeNodes: Array<{ x: number; y: number; r: number }>;
  cargos: VesicleCargoItem[];
  budMembranePath: string;
  dockTargetY: number;
  vSnareTip: { x: number; y: number };
};

export function computeTransportVesicleGeometry(input: {
  width: number;
  height: number;
  state: TransportVesicleState;
  coat: VesicleCoatType;
  membraneLayers: 1 | 2;
  ribosomeStudded: boolean;
  cargoCount: number;
  progress: number;
}): TransportVesicleGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const p = clamp(input.progress, 0, 1);
  const easeP = easeInOutQuad(p);

  const cx = width * 0.5;
  const budLift = input.state === 'budding' ? lerp(0, 62, easeP) : 0;
  const dockDrop = input.state === 'docking' ? lerp(0, 44, easeP) : 0;
  const cy = height * 0.5 - 30 - budLift + dockDrop;
  const outerR = TRANSPORT_VESICLE_CONFIG.OUTER_RADIUS;
  const innerR =
    input.membraneLayers === 2 ? outerR - TRANSPORT_VESICLE_CONFIG.INNER_LAYER_GAP : outerR - 14;

  const coatCount =
    input.coat === 'COPII' ? 8 : input.coat === 'COPI' ? 7 : input.coat === 'clathrin' ? 6 : 4;
  const uncoatShift =
    input.state === 'uncoating' ? lerp(12, TRANSPORT_VESICLE_CONFIG.UNCOAT_EXPANSION, easeP) : 0;
  const coatR = outerR + TRANSPORT_VESICLE_CONFIG.COAT_STANDOFF + uncoatShift;
  const coatOpacity =
    input.coat === 'none'
      ? 0
      : input.state === 'uncoating'
      ? lerp(0.95, 0.18, easeP)
      : 1;

  const coatSegments: VesicleCoatSegment[] = [];
  if (input.coat !== 'none') {
    for (let i = 0; i < coatCount; i += 1) {
      const a0 = (i / coatCount) * Math.PI * 2 - Math.PI * 0.5;
      const a1 = ((i + 1) / coatCount) * Math.PI * 2 - Math.PI * 0.5;
      const aMid = (a0 + a1) * 0.5;
      const spanTrim = input.coat === 'retromer' ? 0.16 : 0.08;
      const pt1 = polar(cx, cy, coatR, a0 + spanTrim);
      const pt2 = polar(cx, cy, coatR, a1 - spanTrim);
      const node = polar(cx, cy, coatR + 12, aMid);
      coatSegments.push({
        index: i,
        angle: aMid,
        x1: pt1.x,
        y1: pt1.y,
        x2: pt2.x,
        y2: pt2.y,
        nx: Math.cos(aMid),
        ny: Math.sin(aMid),
        nodeX: node.x,
        nodeY: node.y,
      });
    }
  }

  const ribosomeNodes: Array<{ x: number; y: number; r: number }> = [];
  if (input.ribosomeStudded) {
    const riboCount = 10;
    for (let i = 0; i < riboCount; i += 1) {
      const a = (i / riboCount) * Math.PI * 2 + 0.15;
      const pos = polar(cx, cy, outerR + 22, a);
      ribosomeNodes.push({ x: pos.x, y: pos.y, r: 16 });
    }
  }

  const nCargo = clamp(Math.round(input.cargoCount), 0, 5);
  const cargoKinds: Array<'circle' | 'triangle' | 'square'> = ['circle', 'triangle', 'square'];
  const cargos: VesicleCargoItem[] = [];
  for (let i = 0; i < nCargo; i += 1) {
    const a = (i / Math.max(1, nCargo)) * Math.PI * 2 - Math.PI * 0.35;
    const dist = nCargo === 1 ? 0 : innerR * 0.42;
    cargos.push({
      index: i,
      x: cx + Math.cos(a) * dist,
      y: cy + Math.sin(a) * dist,
      r: 22,
      kind: cargoKinds[i % cargoKinds.length],
    });
  }

  const memY = cy + outerR + lerp(36, 78, easeP);
  const neckHalf = lerp(74, 24, easeP);
  const budMembranePath =
    input.state === 'budding'
      ? `M ${px(cx - 460)} ${px(memY)} L ${px(cx - neckHalf - 40)} ${px(memY)} Q ${px(cx - neckHalf)} ${px(memY)} ${px(cx - neckHalf * 0.85)} ${px(cy + outerR - 14)} M ${px(cx + neckHalf * 0.85)} ${px(cy + outerR - 14)} Q ${px(cx + neckHalf)} ${px(memY)} ${px(cx + neckHalf + 40)} ${px(memY)} L ${px(cx + 460)} ${px(memY)}`
      : '';

  const dockTargetY = height * 0.5 + outerR + 96;
  const vSnareTip = { x: cx, y: cy + outerR + 58 };

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    outerR,
    innerR,
    coatSegments,
    coatOpacity,
    ribosomeNodes,
    cargos,
    budMembranePath,
    dockTargetY,
    vSnareTip,
  };
}
