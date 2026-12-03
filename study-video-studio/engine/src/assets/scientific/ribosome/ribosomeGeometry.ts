import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import {
  RIBOSOME_CONFIG,
  type RibosomeHighlightSite,
  type RibosomeState,
  type RibosomeVariant,
} from './ribosomeConfig';

export type RibosomeSiteBox = {
  id: 'E' | 'P' | 'A';
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
};

export type RibosomeGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  scale: number;
  largeOffsetY: number;
  smallOffsetY: number;
  showLarge: boolean;
  showSmall: boolean;
  sitesAlpha: number;
  largePath: string;
  largeGlossPath: string;
  smallPath: string;
  smallGroovePath: string;
  exitTunnelPath: string;
  efgPocketPath: string;
  ptcPos: { x: number; y: number; r: number };
  sites: RibosomeSiteBox[];
  largeLabelPos: { x: number; y: number };
  smallLabelPos: { x: number; y: number };
  largeSubunitText: string;
  smallSubunitText: string;
};

export function computeRibosomeGeometry(input: {
  width: number;
  height: number;
  variant: RibosomeVariant;
  state: RibosomeState;
  highlightSite: RibosomeHighlightSite;
  progress: number;
  largeOffsetY?: number;
  smallOffsetY?: number;
}): RibosomeGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.52;
  const p = clamp(input.progress, 0, 1);
  const scale = input.variant === '80S' ? RIBOSOME_CONFIG.SCALE_80S : 1;

  const lw = RIBOSOME_CONFIG.LARGE_W_70S * scale;
  const lh = RIBOSOME_CONFIG.LARGE_H_70S * scale;
  const sw = RIBOSOME_CONFIG.SMALL_W_70S * scale;
  const sh = RIBOSOME_CONFIG.SMALL_H_70S * scale;

  const split = input.state === 'dissociated' ? easeInOutQuad(p) : 0;
  const largeOffsetY =
    input.largeOffsetY !== undefined
      ? input.largeOffsetY
      : -lerp(0, RIBOSOME_CONFIG.DISSOCIATE_OFFSET_Y, split);
  const smallOffsetY =
    input.smallOffsetY !== undefined
      ? input.smallOffsetY
      : lerp(0, RIBOSOME_CONFIG.DISSOCIATE_OFFSET_Y * 0.85, split);

  const showLarge = input.state !== 'small-only';
  const showSmall = input.state !== 'large-only';

  const sitesAlpha =
    input.state === 'sites-visible'
      ? lerp(0.35, 1, easeInOutQuad(p))
      : input.highlightSite !== 'none'
      ? 1
      : 0;

  // 大亚基（穹顶冠 + 中央突起 + 右侧 EF-G 结合切角）
  const lTop = cy - lh + 18 + largeOffsetY;
  const lBot = cy + 18 + largeOffsetY;
  const lHalf = lw * 0.5;

  const largePath = [
    `M ${px(cx - lHalf)} ${px(lBot - 36 * scale)}`,
    `C ${px(cx - lHalf)} ${px(lTop + 30 * scale)}, ${px(cx - lHalf * 0.72)} ${px(lTop)}, ${px(cx - lHalf * 0.34)} ${px(lTop)}`,
    `L ${px(cx - lHalf * 0.16)} ${px(lTop - 28 * scale)}`,
    `L ${px(cx + lHalf * 0.14)} ${px(lTop - 28 * scale)}`,
    `L ${px(cx + lHalf * 0.3)} ${px(lTop)}`,
    `C ${px(cx + lHalf * 0.74)} ${px(lTop)}, ${px(cx + lHalf)} ${px(lTop + 42 * scale)}, ${px(cx + lHalf)} ${px(lBot - 90 * scale)}`,
    `L ${px(cx + lHalf - 34 * scale)} ${px(lBot - 68 * scale)}`,
    `L ${px(cx + lHalf - 34 * scale)} ${px(lBot - 24 * scale)}`,
    `L ${px(cx + lHalf - 10 * scale)} ${px(lBot)}`,
    `L ${px(cx - lHalf + 24 * scale)} ${px(lBot)}`,
    `Q ${px(cx - lHalf)} ${px(lBot)} ${px(cx - lHalf)} ${px(lBot - 36 * scale)}`,
    'Z',
  ].join(' ');

  const largeGlossPath = [
    `M ${px(cx - lHalf * 0.72)} ${px(lTop + 44 * scale)}`,
    `Q ${px(cx - lHalf * 0.35)} ${px(lTop + 16 * scale)} ${px(cx + lHalf * 0.12)} ${px(lTop + 18 * scale)}`,
  ].join(' ');

  // 小亚基（底部几何摇篮 + 顶面 mRNA 通道凹槽）
  const sTop = cy + 32 + smallOffsetY;
  const sBot = sTop + sh;
  const sHalf = sw * 0.5;

  const smallPath = [
    `M ${px(cx - sHalf + 26 * scale)} ${px(sTop)}`,
    `L ${px(cx + sHalf - 26 * scale)} ${px(sTop)}`,
    `Q ${px(cx + sHalf)} ${px(sTop)} ${px(cx + sHalf)} ${px(sTop + 34 * scale)}`,
    `L ${px(cx + sHalf)} ${px(sBot - 56 * scale)}`,
    `C ${px(cx + sHalf)} ${px(sBot)}, ${px(cx + sHalf * 0.55)} ${px(sBot)}, ${px(cx)} ${px(sBot)}`,
    `C ${px(cx - sHalf * 0.55)} ${px(sBot)}, ${px(cx - sHalf)} ${px(sBot)}, ${px(cx - sHalf)} ${px(sBot - 56 * scale)}`,
    `L ${px(cx - sHalf)} ${px(sTop + 34 * scale)}`,
    `Q ${px(cx - sHalf)} ${px(sTop)} ${px(cx - sHalf + 26 * scale)} ${px(sTop)}`,
    'Z',
  ].join(' ');

  const smallGroovePath = `M ${px(cx - sHalf + 34 * scale)} ${px(sTop + 18 * scale)} L ${px(cx + sHalf - 34 * scale)} ${px(sTop + 18 * scale)}`;

  // 肽链出口通道（从 PTC 穿过大亚基顶部）
  const exitW = 46 * scale;
  const exitTunnelPath = [
    `M ${px(cx - exitW * 0.5)} ${px(lBot - 150 * scale)}`,
    `L ${px(cx - exitW * 0.5)} ${px(lTop - 22 * scale)}`,
    `L ${px(cx + exitW * 0.5)} ${px(lTop - 22 * scale)}`,
    `L ${px(cx + exitW * 0.5)} ${px(lBot - 150 * scale)}`,
    'Z',
  ].join(' ');

  // EF-G 结合槽（大亚基右侧）
  const efgPocketPath = [
    `M ${px(cx + lHalf - 34 * scale)} ${px(lBot - 92 * scale)}`,
    `L ${px(cx + lHalf + 18 * scale)} ${px(lBot - 92 * scale)}`,
    `L ${px(cx + lHalf + 18 * scale)} ${px(lBot - 16 * scale)}`,
    `L ${px(cx + lHalf - 34 * scale)} ${px(lBot - 16 * scale)}`,
    'Z',
  ].join(' ');

  // E / P / A 三个功能位点槽
  const slotW = RIBOSOME_CONFIG.SITE_SLOT_W * scale;
  const slotH = RIBOSOME_CONFIG.SITE_SLOT_H * scale;
  const gap = RIBOSOME_CONFIG.SITE_GAP * scale;
  const slotY = cy - slotH * 0.62 + largeOffsetY * 0.45;
  const siteIds: Array<'E' | 'P' | 'A'> = ['E', 'P', 'A'];
  const sites: RibosomeSiteBox[] = siteIds.map((id, idx) => {
    const offset = (idx - 1) * (slotW + gap);
    const sx = cx + offset - slotW * 0.5;
    return {
      id,
      x: sx,
      y: slotY,
      w: slotW,
      h: slotH,
      cx: sx + slotW * 0.5,
      cy: slotY + slotH * 0.5,
    };
  });

  // PTC（肽酰转移酶中心，位于 P 与 A 交界上方）
  const ptcPos = {
    x: cx + (slotW + gap) * 0.5,
    y: slotY - 22 * scale,
    r: 28 * scale,
  };

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    scale,
    largeOffsetY,
    smallOffsetY,
    showLarge,
    showSmall,
    sitesAlpha,
    largePath,
    largeGlossPath,
    smallPath,
    smallGroovePath,
    exitTunnelPath,
    efgPocketPath,
    ptcPos,
    sites,
    largeLabelPos: { x: cx - lHalf * 0.62, y: lTop + 96 * scale },
    smallLabelPos: { x: cx - sHalf * 0.62, y: sBot - 44 * scale },
    largeSubunitText: input.variant === '80S' ? '60S' : '50S',
    smallSubunitText: input.variant === '80S' ? '40S' : '30S',
  };
}
