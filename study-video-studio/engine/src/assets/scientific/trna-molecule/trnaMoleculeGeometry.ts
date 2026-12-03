import { clamp, lerp, px } from '../../../lib/anim';
import {
  TRNA_MOLECULE_CONFIG,
  type TrnaMoleculeState,
} from './trnaMoleculeConfig';

export type TrnaPeptideBead = {
  cx: number;
  cy: number;
  r: number;
  index: number;
};

export type TrnaMoleculeGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  bodyPath: string;
  innerStemPath: string;
  anticodonBases: string[];
  teethX: number[];
  teethTopY: number;
  teethBotY: number;
  anticodonBox: { x: number; y: number; w: number; h: number };
  cargoAnchor: { x: number; y: number };
  aminoAcidPos: { cx: number; cy: number; r: number };
  peptideBeads: TrnaPeptideBead[];
  peptideBondPath: string;
};

export function computeTrnaMoleculeGeometry(input: {
  width: number;
  height: number;
  state: TrnaMoleculeState;
  progress: number;
  anticodon: string;
  peptideCount: number;
}): TrnaMoleculeGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.54;
  const p = clamp(input.progress, 0, 1);

  const halfStem = TRNA_MOLECULE_CONFIG.STEM_W * 0.5;
  const halfH = TRNA_MOLECULE_CONFIG.BODY_H * 0.5;
  const wingW = TRNA_MOLECULE_CONFIG.WING_W;
  const wingH = TRNA_MOLECULE_CONFIG.WING_H;

  const topY = cy - halfH;
  const botY = cy + halfH;
  const wingTop = cy - wingH * 0.5;
  const wingBot = cy + wingH * 0.5;

  // 包豪斯几何化三叶草-适配体轮廓（3'-CCA 接受臂 + D/TΨC 侧耳 + 底部反密码子环）
  const bodyPath = [
    `M ${px(cx - halfStem)} ${px(topY)}`,
    `L ${px(cx + halfStem)} ${px(topY)}`,
    `L ${px(cx + halfStem)} ${px(wingTop)}`,
    `L ${px(cx + halfStem + wingW - 22)} ${px(wingTop)}`,
    `Q ${px(cx + halfStem + wingW)} ${px(wingTop)} ${px(cx + halfStem + wingW)} ${px(cy)}`,
    `Q ${px(cx + halfStem + wingW)} ${px(wingBot)} ${px(cx + halfStem + wingW - 22)} ${px(wingBot)}`,
    `L ${px(cx + halfStem)} ${px(wingBot)}`,
    `L ${px(cx + halfStem + 16)} ${px(botY - 34)}`,
    `Q ${px(cx + halfStem + 16)} ${px(botY)} ${px(cx + halfStem - 10)} ${px(botY)}`,
    `L ${px(cx - halfStem + 10)} ${px(botY)}`,
    `Q ${px(cx - halfStem - 16)} ${px(botY)} ${px(cx - halfStem - 16)} ${px(botY - 34)}`,
    `L ${px(cx - halfStem)} ${px(wingBot)}`,
    `L ${px(cx - halfStem - wingW + 22)} ${px(wingBot)}`,
    `Q ${px(cx - halfStem - wingW)} ${px(wingBot)} ${px(cx - halfStem - wingW)} ${px(cy)}`,
    `Q ${px(cx - halfStem - wingW)} ${px(wingTop)} ${px(cx - halfStem - wingW + 22)} ${px(wingTop)}`,
    `L ${px(cx - halfStem)} ${px(wingTop)}`,
    'Z',
  ].join(' ');

  const innerStemPath = `M ${px(cx)} ${px(topY + 26)} L ${px(cx)} ${px(botY - 46)}`;

  // 反密码子 3 碱基与向下伸出的配对齿
  const cleanAnti = (input.anticodon || 'UAC').toUpperCase().padEnd(3, 'N').slice(0, 3);
  const anticodonBases = [cleanAnti[0], cleanAnti[1], cleanAnti[2]];
  const teethSpan = 72;
  const teethX = [cx - teethSpan * 0.5, cx, cx + teethSpan * 0.5];
  const teethTopY = botY - 2;
  const teethBotY = botY + 34;

  const anticodonBox = {
    x: cx - 54,
    y: botY - 46,
    w: 108,
    h: 36,
  };

  // 顶部 3'-CCA 挂接锚点
  const cargoAnchor = { x: cx, y: topY - 12 };
  const lift = input.state === 'deacylated' ? lerp(0, 26, p) : 0;
  const aminoAcidPos = {
    cx,
    cy: topY - TRNA_MOLECULE_CONFIG.AA_RADIUS - 16 - lift,
    r: TRNA_MOLECULE_CONFIG.AA_RADIUS,
  };

  // 肽酰态短肽链珠串（向上弯曲伸出）
  const count = Math.max(2, Math.min(6, Math.round(input.peptideCount)));
  const rBead = TRNA_MOLECULE_CONFIG.PEPTIDE_RADIUS;
  const peptideBeads: TrnaPeptideBead[] = [];
  for (let i = 0; i < count; i += 1) {
    const stepY = topY - 38 - i * (rBead * 1.95);
    const waveX = cx + Math.sin(i * 0.95) * 24;
    peptideBeads.push({ cx: waveX, cy: stepY, r: rBead, index: i });
  }

  const peptideBondPath =
    peptideBeads.length > 0
      ? [
          `M ${px(cargoAnchor.x)} ${px(cargoAnchor.y)}`,
          ...peptideBeads.map((b) => `L ${px(b.cx)} ${px(b.cy)}`),
        ].join(' ')
      : '';

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    bodyPath,
    innerStemPath,
    anticodonBases,
    teethX,
    teethTopY,
    teethBotY,
    anticodonBox,
    cargoAnchor,
    aminoAcidPos,
    peptideBeads,
    peptideBondPath,
  };
}
