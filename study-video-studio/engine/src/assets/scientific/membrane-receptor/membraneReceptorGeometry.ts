import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import { pointsToPath } from '../../../lib/geometry';
import {
  MEMBRANE_RECEPTOR_CONFIG,
  type MembraneReceptorState,
  type MembraneReceptorVariant,
} from './membraneReceptorConfig';

export type ReceptorMonomerPaths = {
  cx: number;
  cy: number;
  ectodomainPath: string;
  tmStemPath: string;
  cytosolicPath: string;
  ligandPos: { x: number; y: number };
  cleaveY: number;
};

export type MembraneReceptorGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  monomers: ReceptorMonomerPaths[];
  dimerBridgeY: number;
  cleaveLineY: number | null;
  defaultLabel: string;
  defaultLigandLabel: string;
  pocketOnTop: boolean;
};

function buildMonomer(
  cx: number,
  cy: number,
  variant: MembraneReceptorVariant,
  state: MembraneReceptorState,
  cleaveLift: number
): ReceptorMonomerPaths {
  const bHalf = MEMBRANE_RECEPTOR_CONFIG.BILAYER_HALF;

  if (variant === 'srp-r') {
    // SRP 受体：胞质侧（上方）双亚基对接凹槽
    const ecto = pointsToPath(
      [
        { x: cx - 74, y: cy - bHalf - 165 },
        { x: cx - 34, y: cy - bHalf - 165 },
        { x: cx - 24, y: cy - bHalf - 110 },
        { x: cx + 24, y: cy - bHalf - 110 },
        { x: cx + 34, y: cy - bHalf - 165 },
        { x: cx + 74, y: cy - bHalf - 165 },
        { x: cx + 64, y: cy - bHalf - 12 },
        { x: cx - 64, y: cy - bHalf - 12 },
      ],
      true
    );
    const tm = `M ${px(cx - 24)} ${px(cy - bHalf - 12)} L ${px(cx + 24)} ${px(cy - bHalf - 12)} L ${px(cx + 24)} ${px(cy + bHalf + 18)} L ${px(cx - 24)} ${px(cy + bHalf + 18)} Z`;
    const cyto = `M ${px(cx - 38)} ${px(cy + bHalf + 18)} L ${px(cx + 38)} ${px(cy + bHalf + 18)} L ${px(cx + 28)} ${px(cy + bHalf + 68)} L ${px(cx - 28)} ${px(cy + bHalf + 68)} Z`;
    return {
      cx,
      cy,
      ectodomainPath: ecto,
      tmStemPath: tm,
      cytosolicPath: cyto,
      ligandPos: { x: cx, y: cy - bHalf - 140 },
      cleaveY: cy,
    };
  }

  if (variant === 'kdel-r') {
    // KDEL 受体：7-TM 紧凑桶 + 腔面（下方）V 形抓捕口袋
    const lumenPocket = pointsToPath(
      [
        { x: cx - 68, y: cy + bHalf + 12 },
        { x: cx + 68, y: cy + bHalf + 12 },
        { x: cx + 76, y: cy + bHalf + 132 },
        { x: cx + 34, y: cy + bHalf + 132 },
        { x: cx + 20, y: cy + bHalf + 74 },
        { x: cx - 20, y: cy + bHalf + 74 },
        { x: cx - 34, y: cy + bHalf + 132 },
        { x: cx - 76, y: cy + bHalf + 132 },
      ],
      true
    );
    const tm = `M ${px(cx - 56)} ${px(cy - bHalf - 14)} L ${px(cx + 56)} ${px(cy - bHalf - 14)} L ${px(cx + 56)} ${px(cy + bHalf + 14)} L ${px(cx - 56)} ${px(cy + bHalf + 14)} Z`;
    const cyto = `M ${px(cx - 42)} ${px(cy - bHalf - 14)} L ${px(cx + 42)} ${px(cy - bHalf - 14)} L ${px(cx + 28)} ${px(cy - bHalf - 62)} L ${px(cx - 28)} ${px(cy - bHalf - 62)} Z`;
    return {
      cx,
      cy,
      ectodomainPath: lumenPocket,
      tmStemPath: tm,
      cytosolicPath: cyto,
      ligandPos: { x: cx, y: cy + bHalf + 104 },
      cleaveY: cy,
    };
  }

  if (variant === 'm6p-r') {
    // M6P 受体：大腔面结合域（下方）+ 胞质侧分选尾
    const lumenDomain = pointsToPath(
      [
        { x: cx - 28, y: cy + bHalf + 10 },
        { x: cx + 28, y: cy + bHalf + 10 },
        { x: cx + 82, y: cy + bHalf + 74 },
        { x: cx + 66, y: cy + bHalf + 165 },
        { x: cx + 24, y: cy + bHalf + 165 },
        { x: cx + 18, y: cy + bHalf + 108 },
        { x: cx - 18, y: cy + bHalf + 108 },
        { x: cx - 24, y: cy + bHalf + 165 },
        { x: cx - 66, y: cy + bHalf + 165 },
        { x: cx - 82, y: cy + bHalf + 74 },
      ],
      true
    );
    const tm = `M ${px(cx - 20)} ${px(cy - bHalf - 12)} L ${px(cx + 20)} ${px(cy - bHalf - 12)} L ${px(cx + 20)} ${px(cy + bHalf + 12)} L ${px(cx - 20)} ${px(cy + bHalf + 12)} Z`;
    const cyto = `M ${px(cx - 26)} ${px(cy - bHalf - 12)} L ${px(cx + 26)} ${px(cy - bHalf - 12)} L ${px(cx + 48)} ${px(cy - bHalf - 82)} L ${px(cx - 48)} ${px(cy - bHalf - 82)} Z`;
    return {
      cx,
      cy,
      ectodomainPath: lumenDomain,
      tmStemPath: tm,
      cytosolicPath: cyto,
      ligandPos: { x: cx, y: cy + bHalf + 136 },
      cleaveY: cy,
    };
  }

  if (variant === 'endocytic') {
    // 内吞受体：Y 形胞外配体捕获叉（上方）
    const yFork = pointsToPath(
      [
        { x: cx - 86, y: cy - bHalf - 165 },
        { x: cx - 48, y: cy - bHalf - 165 },
        { x: cx - 16, y: cy - bHalf - 96 },
        { x: cx + 16, y: cy - bHalf - 96 },
        { x: cx + 48, y: cy - bHalf - 165 },
        { x: cx + 86, y: cy - bHalf - 165 },
        { x: cx + 32, y: cy - bHalf - 52 },
        { x: cx + 22, y: cy - bHalf - 10 },
        { x: cx - 22, y: cy - bHalf - 10 },
        { x: cx - 32, y: cy - bHalf - 52 },
      ],
      true
    );
    const tm = `M ${px(cx - 18)} ${px(cy - bHalf - 10)} L ${px(cx + 18)} ${px(cy - bHalf - 10)} L ${px(cx + 18)} ${px(cy + bHalf + 14)} L ${px(cx - 18)} ${px(cy + bHalf + 14)} Z`;
    const cyto = `M ${px(cx - 18)} ${px(cy + bHalf + 14)} L ${px(cx + 18)} ${px(cy + bHalf + 14)} L ${px(cx + 42)} ${px(cy + bHalf + 78)} L ${px(cx - 42)} ${px(cy + bHalf + 78)} Z`;
    return {
      cx,
      cy,
      ectodomainPath: yFork,
      tmStemPath: tm,
      cytosolicPath: cyto,
      ligandPos: { x: cx, y: cy - bHalf - 142 },
      cleaveY: cy,
    };
  }

  // 'sensor' (UPR 应激传感器如 IRE1 / PERK / ATF6)：
  // 上方为胞质效应域（激酶/RNase 或可被 S1P/S2P 剪切入核的 bZIP 结构域），下方为 ER 腔侧应激感知域
  const shiftY = state === 'cleaved' ? -cleaveLift : 0;
  const cytoDomain = pointsToPath(
    [
      { x: cx - 58, y: cy - bHalf - 156 + shiftY },
      { x: cx + 58, y: cy - bHalf - 156 + shiftY },
      { x: cx + 66, y: cy - bHalf - 46 + shiftY },
      { x: cx + 24, y: cy - bHalf - 20 + shiftY },
      { x: cx - 24, y: cy - bHalf - 20 + shiftY },
      { x: cx - 66, y: cy - bHalf - 46 + shiftY },
    ],
    true
  );
  const tm = `M ${px(cx - 20)} ${px(cy - bHalf - 12)} L ${px(cx + 20)} ${px(cy - bHalf - 12)} L ${px(cx + 20)} ${px(cy + bHalf + 14)} L ${px(cx - 20)} ${px(cy + bHalf + 14)} Z`;
  const lumenSensor = pointsToPath(
    [
      { x: cx - 54, y: cy + bHalf + 14 },
      { x: cx + 54, y: cy + bHalf + 14 },
      { x: cx + 70, y: cy + bHalf + 148 },
      { x: cx + 28, y: cy + bHalf + 148 },
      { x: cx + 18, y: cy + bHalf + 92 },
      { x: cx - 18, y: cy + bHalf + 92 },
      { x: cx - 28, y: cy + bHalf + 148 },
      { x: cx - 70, y: cy + bHalf + 148 },
    ],
    true
  );
  return {
    cx,
    cy,
    ectodomainPath: cytoDomain,
    tmStemPath: tm,
    cytosolicPath: lumenSensor,
    ligandPos: { x: cx, y: cy + bHalf + 120 },
    cleaveY: cy - bHalf * 0.15,
  };
}

export function computeMembraneReceptorGeometry(input: {
  width: number;
  height: number;
  variant: MembraneReceptorVariant;
  state: MembraneReceptorState;
  progress: number;
}): MembraneReceptorGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp(input.progress, 0, 1);
  const easeP = easeInOutQuad(p);

  const cleaveLift =
    input.state === 'cleaved' ? lerp(28, MEMBRANE_RECEPTOR_CONFIG.CLEAVE_LIFT_Y, easeP) : 0;

  const monomers: ReceptorMonomerPaths[] =
    input.state === 'dimerized'
      ? [
          buildMonomer(
            cx - lerp(MEMBRANE_RECEPTOR_CONFIG.DIMER_START_OFFSET, MEMBRANE_RECEPTOR_CONFIG.DIMER_LOCK_OFFSET, easeP),
            cy,
            input.variant,
            input.state,
            cleaveLift
          ),
          buildMonomer(
            cx + lerp(MEMBRANE_RECEPTOR_CONFIG.DIMER_START_OFFSET, MEMBRANE_RECEPTOR_CONFIG.DIMER_LOCK_OFFSET, easeP),
            cy,
            input.variant,
            input.state,
            cleaveLift
          ),
        ]
      : [buildMonomer(cx, cy, input.variant, input.state, cleaveLift)];

  const defaultLabel =
    input.variant === 'srp-r'
      ? 'SRP-R'
      : input.variant === 'kdel-r'
      ? 'KDEL-R'
      : input.variant === 'm6p-r'
      ? 'M6P-R'
      : input.variant === 'endocytic'
      ? 'Endocytic-R'
      : 'UPR Sensor';

  const defaultLigandLabel =
    input.variant === 'srp-r'
      ? 'SRP'
      : input.variant === 'kdel-r'
      ? 'KDEL'
      : input.variant === 'm6p-r'
      ? 'M6P'
      : input.variant === 'endocytic'
      ? 'Cargo'
      : 'BiP / Stress';

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    monomers,
    dimerBridgeY: input.variant === 'sensor' ? cy - 110 : cy,
    cleaveLineY: input.state === 'cleaved' ? cy : null,
    defaultLabel,
    defaultLigandLabel,
    pocketOnTop: input.variant === 'srp-r' || input.variant === 'endocytic',
  };
}
