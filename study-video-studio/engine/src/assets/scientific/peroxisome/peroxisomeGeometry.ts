import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import { ngon, pointsToPath } from '../../../lib/geometry';
import {
  PEROXISOME_CONFIG,
  type PeroxisomeState,
} from './peroxisomeConfig';

export type PeroxisomeGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  r: number;
  corePath: string;
  latticeLines: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  oxidasePos: { x: number; y: number };
  catalasePos: { x: number; y: number };
  couplingArcTop: string;
  couplingArcBot: string;
  pulseTopPos: { x: number; y: number };
  pulseBotPos: { x: number; y: number };
};

export function computePeroxisomeGeometry(input: {
  width: number;
  height: number;
  state: PeroxisomeState;
  progress: number;
}): PeroxisomeGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp(input.progress, 0, 1);
  const easeP = easeInOutQuad(p);

  const r = PEROXISOME_CONFIG.RADIUS;
  const coreR = PEROXISOME_CONFIG.CORE_RADIUS;
  const corePath = pointsToPath(ngon(cx, cy, coreR, 6, Math.PI / 6), true);

  // 晶格状晶体核心斜向/正交晶格线
  const latticeLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const step = 28;
  for (let d = -coreR * 1.4; d <= coreR * 1.4; d += step) {
    latticeLines.push({
      x1: cx + d - coreR,
      y1: cy - coreR,
      x2: cx + d + coreR,
      y2: cy + coreR,
    });
    latticeLines.push({
      x1: cx + d + coreR,
      y1: cy - coreR,
      x2: cx + d - coreR,
      y2: cy + coreR,
    });
  }

  const oxidasePos = { x: cx - 134, y: cy - 82 };
  const catalasePos = { x: cx + 134, y: cy - 82 };

  const couplingArcTop = `M ${px(oxidasePos.x + 28)} ${px(oxidasePos.y - 26)} Q ${px(cx)} ${px(cy - 188)} ${px(catalasePos.x - 28)} ${px(catalasePos.y - 26)}`;
  const couplingArcBot = `M ${px(catalasePos.x - 28)} ${px(catalasePos.y + 26)} Q ${px(cx)} ${px(cy - 16)} ${px(oxidasePos.x + 28)} ${px(oxidasePos.y + 26)}`;

  // 沿二次贝塞尔曲线计算耦合反应脉冲点
  const t1 = easeP;
  const p0Top = { x: oxidasePos.x + 28, y: oxidasePos.y - 26 };
  const p1Top = { x: cx, y: cy - 188 };
  const p2Top = { x: catalasePos.x - 28, y: catalasePos.y - 26 };
  const pulseTopPos = {
    x: (1 - t1) * (1 - t1) * p0Top.x + 2 * (1 - t1) * t1 * p1Top.x + t1 * t1 * p2Top.x,
    y: (1 - t1) * (1 - t1) * p0Top.y + 2 * (1 - t1) * t1 * p1Top.y + t1 * t1 * p2Top.y,
  };

  const p0Bot = { x: catalasePos.x - 28, y: catalasePos.y + 26 };
  const p1Bot = { x: cx, y: cy - 16 };
  const p2Bot = { x: oxidasePos.x + 28, y: oxidasePos.y + 26 };
  const pulseBotPos = {
    x: lerp(p0Bot.x, p2Bot.x, t1) * 0 + (1 - t1) * (1 - t1) * p0Bot.x + 2 * (1 - t1) * t1 * p1Bot.x + t1 * t1 * p2Bot.x,
    y: (1 - t1) * (1 - t1) * p0Bot.y + 2 * (1 - t1) * t1 * p1Bot.y + t1 * t1 * p2Bot.y,
  };

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    r,
    corePath,
    latticeLines,
    oxidasePos,
    catalasePos,
    couplingArcTop,
    couplingArcBot,
    pulseTopPos,
    pulseBotPos,
  };
}
