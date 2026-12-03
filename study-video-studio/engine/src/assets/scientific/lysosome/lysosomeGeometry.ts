import { clamp, easeInOutQuad, lerp, polar, px, rad } from '../../../lib/anim';
import {
  LYSOSOME_CONFIG,
  type LysosomeState,
} from './lysosomeConfig';

export type LysosomeGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  r: number;
  outerPath: string;
  glycoTicks: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  pumps: Array<{ x: number; y: number; angleDeg: number }>;
  hydrolases: Array<{ x: number; y: number; r: number; rotDeg: number }>;
  invaginationDropPos: { x: number; y: number };
};

export function computeLysosomeGeometry(input: {
  width: number;
  height: number;
  state: LysosomeState;
  progress: number;
}): LysosomeGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp(input.progress, 0, 1);
  const easeP = easeInOutQuad(p);

  const baseR =
    input.state === 'residual' ? LYSOSOME_CONFIG.RADIUS * 0.86 : LYSOSOME_CONFIG.RADIUS;

  const invagDepth = input.state === 'invaginating' ? lerp(48, 155, easeP) : 0;
  const steps = 64;
  const pts: string[] = [];
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2 - Math.PI * 0.5;
    let rAt = baseR;
    if (input.state === 'residual') {
      rAt = baseR * (1 + 0.06 * Math.sin(a * 5));
    } else if (input.state === 'secondary-hetero') {
      const diff = Math.abs(Math.atan2(Math.sin(a + Math.PI * 0.2), Math.cos(a + Math.PI * 0.2)));
      if (diff < 0.7) {
        rAt = baseR + 48 * Math.cos((diff / 0.7) * Math.PI * 0.5);
      }
    } else if (input.state === 'invaginating') {
      // 顶部偏右处微自噬向内凹陷
      const diff = Math.abs(Math.atan2(Math.sin(a + Math.PI * 0.35), Math.cos(a + Math.PI * 0.35)));
      if (diff < 0.45) {
        const bell = 0.5 * (1 + Math.cos((diff / 0.45) * Math.PI));
        rAt = baseR - invagDepth * bell;
      }
    }
    const pt = polar(cx, cy, rAt, a);
    pts.push(`${i === 0 ? 'M' : 'L'} ${px(pt.x)} ${px(pt.y)}`);
  }
  const outerPath = `${pts.join(' ')} Z`;

  const glycoTicks: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const toothCount = LYSOSOME_CONFIG.GLYCO_TOOTH_COUNT;
  for (let i = 0; i < toothCount; i += 1) {
    const a = (i / toothCount) * Math.PI * 2;
    if (input.state === 'invaginating') {
      const diff = Math.abs(Math.atan2(Math.sin(a + Math.PI * 0.35), Math.cos(a + Math.PI * 0.35)));
      if (diff < 0.5) continue;
    }
    const p1 = polar(cx, cy, baseR - 14, a);
    const p2 = polar(cx, cy, baseR - 38, a);
    glycoTicks.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
  }

  const pumps = LYSOSOME_CONFIG.PROTON_PUMP_ANGLES.map((deg) => {
    const pos = polar(cx, cy, baseR, rad(deg));
    return { x: pos.x, y: pos.y, angleDeg: deg };
  });

  const hydrolases = [
    { x: cx - 108, y: cy - 68, r: 28, rotDeg: 25 },
    { x: cx + 96, y: cy + 88, r: 28, rotDeg: -145 },
    { x: cx - 86, y: cy + 92, r: 26, rotDeg: 65 },
    { x: cx + 104, y: cy - 84, r: 24, rotDeg: 170 },
  ];

  const invaginationDropPos = polar(cx, cy, baseR - invagDepth + 28, -Math.PI * 0.35);

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    r: baseR,
    outerPath,
    glycoTicks,
    pumps,
    hydrolases,
    invaginationDropPos,
  };
}
