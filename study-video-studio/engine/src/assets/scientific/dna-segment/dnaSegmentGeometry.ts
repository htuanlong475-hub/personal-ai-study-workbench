import { clamp } from '../../../lib/anim';
import { pointsToPath, type Vec2 } from '../../../lib/geometry';
import { DNA_SEGMENT_CONFIG, type DnaSegmentState, type DnaSiteKind } from './dnaSegmentConfig';

export function computeDnaSegmentGeometry(input: {
  width: number;
  height: number;
  state: DnaSegmentState;
  progress: number;
  draw: number;
  siteKind: DnaSiteKind;
}) {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cy = height * 0.5;
  const x0 = (width - DNA_SEGMENT_CONFIG.SPAN) * 0.5;
  const safeDraw = clamp(input.draw, 0, 1);
  const p = clamp(input.progress, 0, 1);

  const halfGap = DNA_SEGMENT_CONFIG.DUPLEX_GAP * 0.5;
  const sep = input.state === 'separating' ? DNA_SEGMENT_CONFIG.SEPARATE_SHIFT * p : 0;
  const bubble = input.state === 'unwinding' ? DNA_SEGMENT_CONFIG.BUBBLE_AMP * p : 0;

  const topPts: Vec2[] = [];
  const botPts: Vec2[] = [];
  for (let i = 0; i <= 50; i += 1) {
    const u = (i / 50) * safeDraw;
    const x = x0 + u * DNA_SEGMENT_CONFIG.SPAN;
    const b = bubble > 0 && u >= 0.35 && u <= 0.65 ? Math.sin(((u - 0.35) / 0.3) * Math.PI) * bubble : 0;
    topPts.push({ x, y: cy - halfGap - sep - b });
    botPts.push({ x, y: cy + halfGap + sep + b });
  }

  const siteBox =
    input.siteKind !== 'none' && safeDraw >= 0.5
      ? { x: width * 0.5 - 88, y: cy - halfGap - 14, w: 176, h: DNA_SEGMENT_CONFIG.DUPLEX_GAP + 28 }
      : null;

  return {
    viewBox: `0 0 ${width} ${height}`,
    topPath: pointsToPath(topPts, false),
    botPath: pointsToPath(botPts, false),
    siteBox,
  };
}
