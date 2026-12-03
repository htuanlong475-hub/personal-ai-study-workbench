import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import {
  GOLGI_APPARATUS_CONFIG,
  type GolgiApparatusState,
  type GolgiCompartment,
} from './golgiApparatusConfig';

export type GolgiCisternaGeometry = {
  id: GolgiCompartment;
  label: string;
  y: number;
  halfW: number;
  thickness: number;
  arch: number;
  path: string;
  leftBud: { x: number; y: number; r: number };
  rightBud: { x: number; y: number; r: number };
};

export type GolgiApparatusGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  cisternae: GolgiCisternaGeometry[];
  tgnExitBranches: Array<{ path: string; tipX: number; tipY: number; tag: string }>;
  resolvedActive: GolgiCompartment | 'none';
};

function buildCrescentPath(
  cx: number,
  y: number,
  halfW: number,
  thickness: number,
  arch: number
): string {
  const topY = y - thickness * 0.5;
  const botY = y + thickness * 0.5;
  const bulbR = thickness * 0.78;
  return [
    `M ${px(cx - halfW)} ${px(y)}`,
    `C ${px(cx - halfW - bulbR)} ${px(topY - 12)}, ${px(cx - halfW * 0.62)} ${px(topY - arch)}, ${px(cx)} ${px(topY - arch)}`,
    `C ${px(cx + halfW * 0.62)} ${px(topY - arch)}, ${px(cx + halfW + bulbR)} ${px(topY - 12)}, ${px(cx + halfW)} ${px(y)}`,
    `C ${px(cx + halfW + bulbR)} ${px(botY + 12)}, ${px(cx + halfW * 0.62)} ${px(botY - arch)}, ${px(cx)} ${px(botY - arch)}`,
    `C ${px(cx - halfW * 0.62)} ${px(botY - arch)}, ${px(cx - halfW - bulbR)} ${px(botY + 12)}, ${px(cx - halfW)} ${px(y)}`,
    'Z',
  ].join(' ');
}

export function computeGolgiApparatusGeometry(input: {
  width: number;
  height: number;
  state: GolgiApparatusState;
  activeCompartment: GolgiCompartment | 'none';
  progress: number;
}): GolgiApparatusGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5 + 24;
  const p = clamp(input.progress, 0, 1);
  const easeP = easeInOutQuad(p);

  const resolvedActive: GolgiCompartment | 'none' =
    input.activeCompartment !== 'none'
      ? input.activeCompartment
      : input.state === 'cis-active'
      ? 'cis'
      : input.state === 'medial-active'
      ? 'medial'
      : input.state === 'trans-active'
      ? 'trans'
      : input.state === 'tgn-sorting'
      ? 'TGN'
      : 'none';

  // 从下（CGN 顺面/面对 ER）向上（TGN 反面/分泌分选面）排列 5 层区室
  const specs: Array<{
    id: GolgiCompartment;
    label: string;
    offsetY: number;
    halfW: number;
    thickness: number;
    arch: number;
  }> = [
    { id: 'TGN', label: 'TGN', offsetY: -228, halfW: 310, thickness: 56, arch: 48 },
    { id: 'trans', label: 'trans', offsetY: -114, halfW: 360, thickness: 54, arch: 44 },
    { id: 'medial', label: 'medial', offsetY: 0, halfW: 405, thickness: 54, arch: 40 },
    { id: 'cis', label: 'cis', offsetY: 114, halfW: 380, thickness: 54, arch: 34 },
    { id: 'CGN', label: 'CGN', offsetY: 228, halfW: 325, thickness: 50, arch: 26 },
  ];

  const cisternae: GolgiCisternaGeometry[] = specs.map((s) => {
    const y = cy + s.offsetY;
    const isSel = resolvedActive === s.id;
    const scaleW = isSel ? lerp(1, 1.04, easeP) : 1;
    const halfW = s.halfW * scaleW;
    return {
      id: s.id,
      label: s.label,
      y,
      halfW,
      thickness: s.thickness,
      arch: s.arch,
      path: buildCrescentPath(cx, y, halfW, s.thickness, s.arch),
      leftBud: { x: cx - halfW - 62, y: y + 4, r: 22 },
      rightBud: { x: cx + halfW + 62, y: y + 4, r: 22 },
    };
  });

  const tgnTopY = cy - 228 - 44;
  const branchReach = input.state === 'tgn-sorting' ? lerp(58, 128, easeP) : 64;
  const tgnExitBranches = [
    {
      path: `M ${px(cx - 190)} ${px(tgnTopY)} Q ${px(cx - 245)} ${px(tgnTopY - branchReach * 0.55)} ${px(cx - 295)} ${px(tgnTopY - branchReach)}`,
      tipX: cx - 295,
      tipY: tgnTopY - branchReach,
      tag: 'Constitutive',
    },
    {
      path: `M ${px(cx)} ${px(tgnTopY - 22)} L ${px(cx)} ${px(tgnTopY - 22 - branchReach)}`,
      tipX: cx,
      tipY: tgnTopY - 22 - branchReach,
      tag: 'Regulated',
    },
    {
      path: `M ${px(cx + 190)} ${px(tgnTopY)} Q ${px(cx + 245)} ${px(tgnTopY - branchReach * 0.55)} ${px(cx + 295)} ${px(tgnTopY - branchReach)}`,
      tipX: cx + 295,
      tipY: tgnTopY - branchReach,
      tag: 'M6P → Lyso',
    },
  ];

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    cisternae,
    tgnExitBranches,
    resolvedActive,
  };
}
