import { clamp, easeInOutQuad, lerp, polar, px } from '../../../lib/anim';
import {
  CELL_FRAME_CONFIG,
  type CellFrameState,
} from './cellFrameConfig';

export type CellFrameGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  cellX: number;
  cellY: number;
  cellW: number;
  cellH: number;
  cellRx: number;
  nucleusCx: number;
  nucleusCy: number;
  nucleusR: number;
  nuclearPoreGaps: Array<{ x: number; y: number }>;
  cytoskeletonSpokes: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  corticalMeshPath: string;
  cornerPmArcPath: string;
  cornerCytosolFillPath: string;
  cornerNucleusArcPath: string;
  organelleFade: number;
};

export function computeCellFrameGeometry(input: {
  width: number;
  height: number;
  state: CellFrameState;
  progress: number;
}): CellFrameGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp(input.progress, 0, 1);
  const easeP = easeInOutQuad(p);

  const cellW = CELL_FRAME_CONFIG.CELL_W;
  const cellH = CELL_FRAME_CONFIG.CELL_H;
  const cellX = cx - cellW * 0.5;
  const cellY = cy - cellH * 0.5;
  const cellRx = CELL_FRAME_CONFIG.CELL_RX;

  const nucleusCx = cx - 340;
  const nucleusCy = cy + 16;
  const nucleusR = CELL_FRAME_CONFIG.NUCLEUS_R;

  const nuclearPoreGaps = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    return polar(nucleusCx, nucleusCy, nucleusR, a);
  });

  // 中心体放射微管骨架 + 皮层肌动蛋白网框
  const mtOrigin = { x: nucleusCx + 275, y: nucleusCy - 45 };
  const spokeTargets = [
    { x: cellX + 120, y: cellY + 130 },
    { x: cx - 120, y: cellY + 46 },
    { x: cx + 260, y: cellY + 46 },
    { x: cellX + cellW - 72, y: cellY + 180 },
    { x: cellX + cellW - 56, y: cy + 80 },
    { x: cellX + cellW - 140, y: cellY + cellH - 84 },
    { x: cx + 160, y: cellY + cellH - 46 },
    { x: cx - 220, y: cellY + cellH - 60 },
  ];
  const cytoskeletonSpokes = spokeTargets.map((t) => ({
    x1: mtOrigin.x,
    y1: mtOrigin.y,
    x2: lerp(mtOrigin.x, t.x, input.state === 'with-cytoskeleton' ? lerp(0.55, 1, easeP) : 1),
    y2: lerp(mtOrigin.y, t.y, input.state === 'with-cytoskeleton' ? lerp(0.55, 1, easeP) : 1),
  }));

  const corticalMeshPath = `M ${px(cellX + 64)} ${px(cellY + 64)} L ${px(cellX + cellW - 64)} ${px(cellY + 64)} L ${px(cellX + cellW - 64)} ${px(cellY + cellH - 64)} L ${px(cellX + 64)} ${px(cellY + cellH - 64)} Z`;

  // 局部角落质膜放大（E07/E08/E12/E13 宏微观过渡舞台）
  const cornerPmArcPath = `M 140 240 Q 980 280 1540 940`;
  const cornerCytosolFillPath = `M 0 1080 L 0 240 L 140 240 Q 980 280 1540 940 L 1540 1080 Z`;
  const cornerNucleusArcPath = `M 0 680 A 380 380 0 0 1 420 1080`;

  const organelleFade =
    input.state === 'cytosol-only' ? lerp(0.28, 0.06, easeP) : 1;

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    cellX,
    cellY,
    cellW,
    cellH,
    cellRx,
    nucleusCx,
    nucleusCy,
    nucleusR,
    nuclearPoreGaps,
    cytoskeletonSpokes,
    corticalMeshPath,
    cornerPmArcPath,
    cornerCytosolFillPath,
    cornerNucleusArcPath,
    organelleFade,
  };
}
