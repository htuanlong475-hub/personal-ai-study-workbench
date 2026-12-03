import { clamp, lerp, rad } from '../../../lib/anim';
import { arcPoints, pointsToPath, type Vec2 } from '../../../lib/geometry';
import { NUCLEOSOME_CONFIG, type NucleosomeState } from './nucleosomeConfig';

export function computeNucleosomeGeometry(input: {
  width: number;
  height: number;
  state: NucleosomeState;
  progress: number;
  spin: number;
}) {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const r = NUCLEOSOME_CONFIG.CORE_RADIUS;
  const p = clamp(input.progress, 0, 1);
  const unwrap = input.state === 'unwinding' ? p : 0;
  const armDrop = lerp(0, 56, unwrap);

  // 背面缠绕弧段（绕核心后侧）
  const backArc = pointsToPath(
    arcPoints(cx, cy, r + 14, rad(205), rad(335), 24),
    false
  );

  // 正面两道 DNA 缠绕带（压在核心前面）
  const makeWrap = (yOff: number): string => {
    const pts: Vec2[] = [];
    for (let i = 0; i <= 24; i += 1) {
      const k = i / 24;
      const x = lerp(cx - r * 1.06, cx + r * 1.06, k);
      const curve = Math.sin(k * Math.PI) * 32;
      pts.push({ x, y: cy + yOff + curve });
    }
    return pointsToPath(pts, false);
  };

  const leftArm = pointsToPath([
    { x: cx - r * 1.06 - NUCLEOSOME_CONFIG.ARM_LENGTH, y: cy - 38 - armDrop },
    { x: cx - r * 1.06, y: cy - 38 },
  ]);
  const rightArm = pointsToPath([
    { x: cx + r * 1.06, y: cy + 38 },
    { x: cx + r * 1.06 + NUCLEOSOME_CONFIG.ARM_LENGTH, y: cy + 38 + armDrop },
  ]);

  // 伸出的单条 N 端尾部
  const tailPts: Vec2[] = [];
  for (let i = 0; i <= 20; i += 1) {
    const u = i / 20;
    tailPts.push({
      x: cx + r * 0.72 + u * 160,
      y: cy - r * 0.68 - u * 45 + Math.sin(u * Math.PI * 2) * 18,
    });
  }

  // 6 个正电荷锚点坐标
  const chargeNodes: Vec2[] = [30, 90, 150, 210, 270, 330].map((d) => {
    const a = rad(d + input.spin * 360);
    return { x: cx + Math.cos(a) * (r * 0.62), y: cy + Math.sin(a) * (r * 0.62) };
  });

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    r,
    backArc,
    frontWrapTop: makeWrap(-38),
    frontWrapBot: makeWrap(38),
    leftArm,
    rightArm,
    tailPath: pointsToPath(tailPts, false),
    chargeNodes,
  };
}
