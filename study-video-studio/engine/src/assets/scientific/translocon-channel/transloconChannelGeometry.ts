import { clamp, easeInOutQuad, lerp } from '../../../lib/anim';
import {
  TRANSLOCON_CHANNEL_CONFIG,
  type TransloconChannelState,
} from './transloconChannelConfig';

export type TransloconChannelGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  wallW: number;
  wallH: number;
  poreHalf: number;
  leftWallX: number;
  rightWallX: number;
  plugOpenRatio: number;
  plugCenter: { x: number; y: number };
  plugAngleDeg: number;
  directionSign: 1 | -1 | 0;
  flowOffset: number;
  collarLeftX: number;
  collarRightX: number;
  collarW: number;
};

export function computeTransloconChannelGeometry(input: {
  width: number;
  height: number;
  state: TransloconChannelState;
  progress: number;
}): TransloconChannelGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp(input.progress, 0, 1);
  const easeP = easeInOutQuad(p);

  const wallW = TRANSLOCON_CHANNEL_CONFIG.WALL_W;
  const wallH = TRANSLOCON_CHANNEL_CONFIG.WALL_H;
  const closedHalf = TRANSLOCON_CHANNEL_CONFIG.CLOSED_PORE_HALF;
  const openHalf = TRANSLOCON_CHANNEL_CONFIG.OPEN_PORE_HALF;

  const openFactor =
    input.state === 'open' || input.state === 'retro-translocating'
      ? lerp(0.35, 1, easeP)
      : 0;

  const poreHalf = lerp(closedHalf, openHalf, openFactor);
  const leftWallX = cx - poreHalf - wallW;
  const rightWallX = cx + poreHalf;

  const plugCenter = {
    x: lerp(cx, cx - poreHalf - 54, openFactor),
    y: lerp(cy + 34, cy + wallH * 0.5 + 34, openFactor),
  };
  const plugAngleDeg = lerp(0, -48, openFactor);

  const directionSign: 1 | -1 | 0 =
    input.state === 'open' ? 1 : input.state === 'retro-translocating' ? -1 : 0;

  const flowOffset = lerp(-36, 36, p);
  const collarW = TRANSLOCON_CHANNEL_CONFIG.COLLAR_SPAN;

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    wallW,
    wallH,
    poreHalf,
    leftWallX,
    rightWallX,
    plugOpenRatio: openFactor,
    plugCenter,
    plugAngleDeg,
    directionSign,
    flowOffset,
    collarLeftX: leftWallX - collarW + 16,
    collarRightX: rightWallX + wallW - 16,
    collarW,
  };
}
