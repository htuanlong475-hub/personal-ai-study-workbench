import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import {
  ENDOPLASMIC_RETICULUM_CONFIG,
  type EndoplasmicReticulumState,
} from './endoplasmicReticulumConfig';

export type ErCisternaRect = {
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rx: number;
};

export type EndoplasmicReticulumGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  showRer: boolean;
  showSer: boolean;
  showNuclearAnchor: boolean;
  nuclearPath: string;
  cisternae: ErCisternaRect[];
  bridges: Array<{ x: number; y: number; w: number; h: number }>;
  ribosomes: Array<{ x: number; y: number; r: number }>;
  serTubules: string[];
  serJunctionNodes: Array<{ x: number; y: number; r: number }>;
  stressTangles: Array<{ path: string; cx: number; cy: number }>;
};

export function computeEndoplasmicReticulumGeometry(input: {
  width: number;
  height: number;
  state: EndoplasmicReticulumState;
  progress: number;
}): EndoplasmicReticulumGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp(input.progress, 0, 1);
  const easeP = easeInOutQuad(p);

  const showRer = input.state !== 'sER-only';
  const showSer = input.state !== 'rER-only';
  const showNuclearAnchor = input.state !== 'sER-only';

  const swellFactor = input.state === 'stressed' ? lerp(1.12, 1.42, easeP) : 1;
  const rerShiftX = input.state === 'rER-only' ? 210 : 0;
  const serShiftX = input.state === 'sER-only' ? -300 : 0;

  // 核膜连续锚定弧
  const nucX = 320 + rerShiftX;
  const nuclearPath = `M ${px(nucX - 95)} ${px(cy - 310)} Q ${px(nucX + 55)} ${px(cy)} ${px(nucX - 95)} ${px(cy + 310)}`;

  // 4 层平行扁平 rER 囊泡
  const cisCount = ENDOPLASMIC_RETICULUM_CONFIG.RER_CISTERNAE_COUNT;
  const cisBaseX = 415 + rerShiftX;
  const cisW = 580;
  const cisH = 74 * swellFactor;
  const cisStepY = 132;
  const startY = cy - ((cisCount - 1) * cisStepY) * 0.5 - cisH * 0.5;

  const cisternae: ErCisternaRect[] = [];
  const bridges: Array<{ x: number; y: number; w: number; h: number }> = [];
  const ribosomes: Array<{ x: number; y: number; r: number }> = [];

  if (showRer) {
    for (let i = 0; i < cisCount; i += 1) {
      const indent = (i % 2) * 26;
      const x = cisBaseX + indent;
      const y = startY + i * cisStepY;
      const w = cisW - indent * 1.4;
      cisternae.push({ index: i, x, y, w, h: cisH, rx: cisH * 0.48 });

      if (i < cisCount - 1) {
        const bx = i % 2 === 0 ? x + w * 0.25 : x + w * 0.68;
        bridges.push({ x: bx, y: y + cisH - 8, w: 34, h: cisStepY - cisH + 16 });
      }

      // 胞质侧表面核糖体颗粒
      const riboCount = 6;
      for (let k = 0; k < riboCount; k += 1) {
        const rx = lerp(x + 48, x + w - 48, k / (riboCount - 1));
        ribosomes.push({ x: rx, y: y - 13, r: 11 });
        if (i === cisCount - 1 || k % 2 === 1) {
          ribosomes.push({ x: rx + 12, y: y + cisH + 13, r: 11 });
        }
      }
    }
  }

  // sER 光滑相互连通管网
  const sx0 = 1015 + serShiftX;
  const serTubules = showSer
    ? [
        `M ${px(sx0)} ${px(cy - 130)} C ${px(sx0 + 120)} ${px(cy - 240)}, ${px(sx0 + 260)} ${px(cy - 240)}, ${px(sx0 + 360)} ${px(cy - 120)} C ${px(sx0 + 440)} ${px(cy - 20)}, ${px(sx0 + 460)} ${px(cy + 150)}, ${px(sx0 + 310)} ${px(cy + 210)}`,
        `M ${px(sx0 - 15)} ${px(cy + 10)} L ${px(sx0 + 230)} ${px(cy + 10)} C ${px(sx0 + 320)} ${px(cy + 10)}, ${px(sx0 + 430)} ${px(cy - 80)}, ${px(sx0 + 510)} ${px(cy - 20)}`,
        `M ${px(sx0 + 110)} ${px(cy - 185)} L ${px(sx0 + 110)} ${px(cy + 160)} C ${px(sx0 + 110)} ${px(cy + 240)}, ${px(sx0 + 240)} ${px(cy + 250)}, ${px(sx0 + 350)} ${px(cy + 185)}`,
        `M ${px(sx0 + 250)} ${px(cy - 190)} L ${px(sx0 + 250)} ${px(cy + 205)}`,
        `M ${px(sx0)} ${px(cy + 135)} Q ${px(sx0 + 160)} ${px(cy + 120)} ${px(sx0 + 440)} ${px(cy + 145)}`,
      ]
    : [];

  const serJunctionNodes = showSer
    ? [
        { x: sx0 + 110, y: cy + 10, r: 24 },
        { x: sx0 + 250, y: cy + 10, r: 24 },
        { x: sx0 + 250, y: cy + 140, r: 22 },
        { x: sx0 + 110, y: cy - 175, r: 22 },
        { x: sx0 + 380, y: cy - 85, r: 20 },
      ]
    : [];

  const stressTangles =
    input.state === 'stressed'
      ? cisternae.slice(0, 3).map((c, idx) => {
          const tx = c.x + c.w * (0.35 + idx * 0.16);
          const ty = c.y + c.h * 0.5;
          return {
            cx: tx,
            cy: ty,
            path: `M ${px(tx - 46)} ${px(ty)} L ${px(tx - 24)} ${px(ty - 18)} L ${px(tx)} ${px(ty + 18)} L ${px(tx + 24)} ${px(ty - 16)} L ${px(tx + 46)} ${px(ty + 6)}`,
          };
        })
      : [];

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    showRer,
    showSer,
    showNuclearAnchor,
    nuclearPath,
    cisternae,
    bridges,
    ribosomes,
    serTubules,
    serJunctionNodes,
    stressTangles,
  };
}
