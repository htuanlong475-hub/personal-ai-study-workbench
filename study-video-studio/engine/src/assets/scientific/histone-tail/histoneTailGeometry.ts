import { clamp, lerp } from '../../../lib/anim';
import { pointsToPath, type Vec2 } from '../../../lib/geometry';
import { HISTONE_TAIL_CONFIG, type HistoneTailState } from './histoneTailConfig';

export function computeHistoneTailGeometry(input: {
  width: number;
  height: number;
  state: HistoneTailState;
  progress: number;
  draw: number;
  siteCount: number;
  bend: number;
}) {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cy = height * 0.5;
  const x0 = (width - HISTONE_TAIL_CONFIG.SPAN) * 0.5;
  const safeDraw = clamp(input.draw, 0, 1);
  const bendAmp = lerp(18, 95, clamp(input.bend + (input.state === 'unwinding' ? input.progress * 0.6 : 0), 0, 1));

  const pts: Vec2[] = [];
  for (let i = 0; i <= 40; i += 1) {
    const u = (i / 40) * safeDraw;
    pts.push({
      x: x0 + u * HISTONE_TAIL_CONFIG.SPAN,
      y: cy + Math.sin(u * Math.PI * 2) * bendAmp,
    });
  }

  const count = Math.max(2, input.siteCount);
  const sites = Array.from({ length: count }, (_, i) => {
    const u = (i + 1) / (count + 1);
    const x = x0 + u * HISTONE_TAIL_CONFIG.SPAN;
    const y = cy + Math.sin(u * Math.PI * 2) * bendAmp;
    return { id: `site-${i}`, x, y, stemTopY: y - 48, visible: u <= safeDraw };
  });

  return {
    viewBox: `0 0 ${width} ${height}`,
    tailPath: pointsToPath(pts, false),
    anchor: { x: x0, y: cy },
    sites,
  };
}
