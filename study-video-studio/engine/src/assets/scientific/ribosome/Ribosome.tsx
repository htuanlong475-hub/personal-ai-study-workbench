import React, { useId, useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, GLOSS, LIGHT, LW } from '../../../theme';
import { luminance, mix, rgba, shade, tint } from '../../../lib/color';
import { clamp } from '../../../lib/anim';
import { RIBOSOME_CONFIG, type RibosomeProps } from './ribosomeConfig';
import { computeRibosomeGeometry } from './ribosomeGeometry';

export const Ribosome: React.FC<RibosomeProps> = ({
  width = RIBOSOME_CONFIG.DEFAULT_WIDTH,
  height = RIBOSOME_CONFIG.DEFAULT_HEIGHT,
  variant = '70S',
  state = 'assembled',
  highlightSite = 'none',
  progress = 0,
  showLabels = true,
  opacity = 1,
  largeColor,
  smallColor,
  largeOffsetY,
  smallOffsetY,
  largeOpacity = 1,
  embedded16SGroove = false,
  cutawayRightPocket = false,
  siteColors,
  siteStrokeColors,
}) => {
  const uid = useId();
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeRibosomeGeometry({
        width,
        height,
        variant,
        state,
        highlightSite,
        progress: safeP,
        largeOffsetY,
        smallOffsetY,
      }),
    [width, height, variant, state, highlightSite, safeP, largeOffsetY, smallOffsetY]
  );

  const largeBase =
    largeColor ?? (variant === '80S' ? mix(C.blue, C.purple, 0.28) : C.blue);
  const smallBase =
    smallColor ?? (variant === '80S' ? mix(C.teal, C.blue, 0.22) : C.teal);

  const largeFill = hl > 0 ? mix(largeBase, C.yellow, hl * 0.38) : largeBase;
  const smallFill = hl > 0 ? mix(smallBase, C.yellow, hl * 0.38) : smallBase;
  const strokeW = hl > 0 ? LW.heavy : LW.bold;
  const largeLabelColor = luminance(largeFill) > 0.45 ? C.ink : C.white;
  const smallLabelColor = luminance(smallFill) > 0.45 ? C.ink : C.white;
  const safeLargeOpacity = clamp(largeOpacity, 0, 1);

  const gradLargeId = `ribo-large-${uid}`;
  const gradSmallId = `ribo-small-${uid}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Ribosome ${variant}`}
    >
      <defs>
        <linearGradient id={gradLargeId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={tint(largeFill, 0.14)} />
          <stop offset="100%" stopColor={shade(largeFill, 0.14)} />
        </linearGradient>
        <linearGradient id={gradSmallId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={tint(smallFill, 0.14)} />
          <stop offset="100%" stopColor={shade(smallFill, 0.14)} />
        </linearGradient>
      </defs>

      {/* 大亚基 */}
      {geom.showLarge && (
        <g opacity={safeLargeOpacity}>
          <path
            d={geom.largePath}
            transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
            fill={rgba(C.ink, LIGHT.alpha)}
          />
          {hl > 0 && (
            <path
              d={geom.largePath}
              fill="none"
              stroke={rgba(C.yellow, RIBOSOME_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
              strokeWidth={LW.chain * 2}
              strokeLinejoin="round"
            />
          )}
          <path
            d={geom.largePath}
            fill={`url(#${gradLargeId})`}
            stroke={C.ink}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
          <path
            d={geom.largeGlossPath}
            fill="none"
            stroke={rgba(C.white, GLOSS.alpha)}
            strokeWidth={LW.bold}
            strokeLinecap="round"
          />
          {cutawayRightPocket && (
            <rect
              x={geom.cx + 96 * geom.scale}
              y={geom.cy - 135 * geom.scale + geom.largeOffsetY}
              width={198 * geom.scale}
              height={160 * geom.scale}
              rx={16}
              fill={rgba(C.paper, 0.88)}
              stroke={C.ink}
              strokeWidth={LW.line}
              strokeDasharray="10 6"
            />
          )}
        </g>
      )}

      {/* 小亚基 */}
      {geom.showSmall && (
        <g>
          <path
            d={geom.smallPath}
            transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
            fill={rgba(C.ink, LIGHT.alpha)}
          />
          {hl > 0 && (
            <path
              d={geom.smallPath}
              fill="none"
              stroke={rgba(C.yellow, RIBOSOME_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
              strokeWidth={LW.chain * 2}
              strokeLinejoin="round"
            />
          )}
          <path
            d={geom.smallPath}
            fill={`url(#${gradSmallId})`}
            stroke={C.ink}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
          <path
            d={geom.smallGroovePath}
            fill="none"
            stroke={rgba(C.paper, 0.55)}
            strokeWidth={LW.line}
            strokeDasharray="12 8"
            strokeLinecap="round"
          />
          {embedded16SGroove && (
            <g>
              <rect
                x={geom.cx - 246 * geom.scale}
                y={geom.cy + 36 * geom.scale + geom.smallOffsetY}
                width={94 * geom.scale}
                height={26 * geom.scale}
                rx={6}
                fill={rgba(C.teal, 0.22)}
                stroke={C.teal}
                strokeWidth={LW.line}
              />
              {[-32, -16, 0, 16, 32].map((dx, ti) => (
                <line
                  key={`g16s-${ti}`}
                  x1={geom.cx - (199 + dx) * geom.scale}
                  y1={geom.cy + 40 * geom.scale + geom.smallOffsetY}
                  x2={geom.cx - (199 + dx) * geom.scale}
                  y2={geom.cy + 58 * geom.scale + geom.smallOffsetY}
                  stroke={C.teal}
                  strokeWidth={LW.line}
                  strokeLinecap="round"
                />
              ))}
            </g>
          )}
        </g>
      )}

      {/* 内部功能剖面（出口通道、E/P/A 槽位、PTC、EF-G 结合位） */}
      {geom.sitesAlpha > 0 && (
        <g opacity={geom.sitesAlpha}>
          {/* 多肽链出口通道 */}
          {geom.showLarge && (
            <path
              d={geom.exitTunnelPath}
              fill={highlightSite === 'exit' ? rgba(C.yellow, 0.85) : rgba(C.paper, 0.82)}
              stroke={highlightSite === 'exit' ? C.red : C.ink}
              strokeWidth={highlightSite === 'exit' ? LW.bold : LW.line}
              strokeDasharray={highlightSite === 'exit' ? undefined : '8 6'}
            />
          )}

          {/* EF-G 结合口袋 */}
          {geom.showLarge && (
            <g>
              <path
                d={geom.efgPocketPath}
                fill={highlightSite === 'EFG' ? rgba(C.yellow, 0.85) : rgba(C.paper, 0.45)}
                stroke={highlightSite === 'EFG' ? C.red : C.ink}
                strokeWidth={highlightSite === 'EFG' ? LW.bold : LW.thin}
                strokeDasharray="6 6"
              />
              {showLabels && (
                <text
                  x={geom.cx + (RIBOSOME_CONFIG.LARGE_W_70S * geom.scale) * 0.5 + 24}
                  y={geom.cy - 28 * geom.scale + geom.largeOffsetY}
                  fill={C.ink}
                  fontFamily={FONT_MONO}
                  fontSize={22 * geom.scale}
                  fontWeight={700}
                >
                  EF-G
                </text>
              )}
            </g>
          )}

          {/* E / P / A 槽位 */}
          {geom.sites.map((site) => {
            const isActive = highlightSite === site.id;
            const customSiteColor = siteColors?.[site.id];
            const customStrokeColor = siteStrokeColors?.[site.id];
            const slotFill = customSiteColor
              ? isActive
                ? tint(customSiteColor, 0.56)
                : tint(customSiteColor, 0.82)
              : isActive
              ? C.yellow
              : site.id === 'P'
              ? tint(C.paper, 0.55)
              : rgba(C.paper, 0.88);
            const haloStroke = customSiteColor
              ? rgba(customSiteColor, 0.72)
              : rgba(C.yellow, 0.65);
            const boxStroke = customStrokeColor ?? (isActive && customSiteColor ? customSiteColor : C.ink);
            return (
              <g key={site.id}>
                {isActive && (
                  <rect
                    x={site.x - 8}
                    y={site.y - 8}
                    width={site.w + 16}
                    height={site.h + 16}
                    rx={18}
                    fill="none"
                    stroke={haloStroke}
                    strokeWidth={LW.heavy}
                  />
                )}
                <rect
                  x={site.x}
                  y={site.y}
                  width={site.w}
                  height={site.h}
                  rx={14}
                  fill={slotFill}
                  stroke={boxStroke}
                  strokeWidth={isActive ? LW.bold : LW.line}
                />
                {showLabels && (
                  <text
                    x={site.cx}
                    y={site.y + 44 * geom.scale}
                    textAnchor="middle"
                    fill={C.ink}
                    fontFamily={FONT_EN}
                    fontSize={34 * geom.scale}
                    fontWeight={800}
                  >
                    {site.id}
                  </text>
                )}
              </g>
            );
          })}

          {/* PTC 肽酰转移酶中心 */}
          {geom.showLarge && (
            <g>
              <circle
                cx={geom.ptcPos.x}
                cy={geom.ptcPos.y}
                r={geom.ptcPos.r}
                fill={highlightSite === 'PTC' ? C.red : C.yellow}
                stroke={C.ink}
                strokeWidth={LW.line}
              />
              {showLabels && (
                <text
                  x={geom.ptcPos.x}
                  y={geom.ptcPos.y + 7 * geom.scale}
                  textAnchor="middle"
                  fill={highlightSite === 'PTC' ? C.white : C.ink}
                  fontFamily={FONT_MONO}
                  fontSize={18 * geom.scale}
                  fontWeight={800}
                >
                  PTC
                </text>
              )}
            </g>
          )}
        </g>
      )}

      {/* 亚基标注 */}
      {showLabels && geom.showLarge && (
        <text
          x={geom.largeLabelPos.x}
          y={geom.largeLabelPos.y}
          textAnchor="middle"
          fill={largeLabelColor}
          fontFamily={FONT_EN}
          fontSize={38 * geom.scale}
          fontWeight={800}
          opacity={safeLargeOpacity}
        >
          {geom.largeSubunitText}
        </text>
      )}
      {showLabels && geom.showSmall && (
        <text
          x={geom.smallLabelPos.x}
          y={geom.smallLabelPos.y}
          textAnchor="middle"
          fill={smallLabelColor}
          fontFamily={FONT_EN}
          fontSize={34 * geom.scale}
          fontWeight={800}
        >
          {geom.smallSubunitText}
        </text>
      )}
    </svg>
  );
};
