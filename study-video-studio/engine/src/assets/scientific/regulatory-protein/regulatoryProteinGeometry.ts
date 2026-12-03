import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import { pointsToPath } from '../../../lib/geometry';
import {
  REG_PROTEIN_CONFIG,
  type ProteinRole,
  type RegulatoryProteinState,
} from './regulatoryProteinConfig';

export function computeRegulatoryProteinGeometry(input: {
  width: number;
  height: number;
  state: RegulatoryProteinState;
  progress: number;
  role: ProteinRole;
}) {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const p = clamp(input.progress, 0, 1);
  const releaseLift =
    input.state === 'released' ? lerp(0, REG_PROTEIN_CONFIG.RELEASE_LIFT_Y, easeInOutQuad(p)) : 0;

  const cx = width * 0.5;
  const cy = height * 0.5 - releaseLift;
  const hw = REG_PROTEIN_CONFIG.BODY_W * 0.5;
  const hh = REG_PROTEIN_CONFIG.BODY_H * 0.5;
  const open = input.state === 'unwinding' ? p : 0;
  const clampTight = input.state === 'bound' ? easeInOutQuad(p) : 0;
  const misfoldK = input.state === 'misfolded' ? lerp(0.55, 1, easeInOutQuad(p)) : 0;
  const notchHalf = lerp(34, 54, open) - lerp(0, 6, clampTight);
  const notchDepth = lerp(42, 62, open) + lerp(0, 8, clampTight);

  // 带底部结合/催化口袋的包豪斯蛋白轮廓；release-factor 底部延伸 tRNA 拟态识别探针；misfolded 塌缩畸变轮廓
  const outlinePath =
    input.state === 'misfolded'
      ? pointsToPath(
          [
            { x: cx - hw + 18 * misfoldK, y: cy - hh + 12 * misfoldK },
            { x: cx - 22, y: cy - hh - 14 * misfoldK },
            { x: cx + 38, y: cy - hh + 18 * misfoldK },
            { x: cx + hw + 10 * misfoldK, y: cy - hh * 0.6 },
            { x: cx + hw - 24 * misfoldK, y: cy + 8 },
            { x: cx + hw - 6, y: cy + hh - 8 * misfoldK },
            { x: cx + 16, y: cy + hh - 26 * misfoldK },
            { x: cx - 24, y: cy + hh + 12 * misfoldK },
            { x: cx - hw - 12 * misfoldK, y: cy + hh * 0.72 },
            { x: cx - hw + 22 * misfoldK, y: cy - 10 },
          ],
          true
        )
      : input.role === 'release-factor'
      ? pointsToPath(
          [
            { x: cx - hw, y: cy - hh },
            { x: cx + hw, y: cy - hh },
            { x: cx + hw, y: cy + hh * 0.55 },
            { x: cx + 44, y: cy + hh },
            { x: cx + 22, y: cy + hh + 56 },
            { x: cx - 22, y: cy + hh + 56 },
            { x: cx - 44, y: cy + hh },
            { x: cx - hw, y: cy + hh * 0.55 },
          ],
          true
        )
      : pointsToPath(
          [
            { x: cx - hw, y: cy - hh },
            { x: cx + hw, y: cy - hh },
            { x: cx + hw, y: cy + hh },
            { x: cx + notchHalf, y: cy + hh },
            { x: cx + notchHalf * 0.65, y: cy + hh - notchDepth },
            { x: cx - notchHalf * 0.65, y: cy + hh - notchDepth },
            { x: cx - notchHalf, y: cy + hh },
            { x: cx - hw, y: cy + hh },
          ],
          true
        );

  const crackPath =
    input.state === 'misfolded'
      ? `M ${px(cx - hw * 0.62)} ${px(cy - hh * 0.68)} L ${px(cx - 12)} ${px(cy - 18)} L ${px(cx + 18)} ${px(cy - 34)} L ${px(cx + 8)} ${px(cy + 22)} L ${px(cx + hw * 0.54)} ${px(cy + hh * 0.45)}`
      : '';

  const tailTagAnchor = {
    x: cx + hw - 22,
    y: input.role === 'release-factor' ? cy + hh * 0.62 : cy + hh - 6,
  };

  const signalPatchCenter = {
    x: cx + hw * 0.58,
    y: cy - hh * 0.46,
  };

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    hw,
    hh,
    misfoldK,
    outlinePath,
    crackPath,
    tailTagAnchor,
    signalPatchCenter,
    boundBarY: cy + hh + 14,
  };
}
