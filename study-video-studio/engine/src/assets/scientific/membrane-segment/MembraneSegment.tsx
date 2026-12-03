import React, { useId, useMemo } from 'react';
import { C, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba, tint } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import {
  MEMBRANE_SEGMENT_CONFIG,
  type MembraneSegmentProps,
} from './membraneSegmentConfig';
import { computeMembraneSegmentGeometry } from './membraneSegmentGeometry';

export const MembraneSegment: React.FC<MembraneSegmentProps> = ({
  width = MEMBRANE_SEGMENT_CONFIG.DEFAULT_WIDTH,
  height = MEMBRANE_SEGMENT_CONFIG.DEFAULT_HEIGHT,
  state = 'flat',
  progress = 0,
  beadCount = MEMBRANE_SEGMENT_CONFIG.DEFAULT_BEAD_COUNT,
  gapWidth = MEMBRANE_SEGMENT_CONFIG.DEFAULT_GAP_WIDTH,
  showGlycocalyx,
  showPolarityLabels = true,
  cytosolColor = C.blue,
  lumenColor = C.teal,
  opacity = 1,
}) => {
  const uid = useId();
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;
  const glycoActive = showGlycocalyx ?? state === 'glycosylated';

  const geom = useMemo(
    () =>
      computeMembraneSegmentGeometry({
        width,
        height,
        state,
        progress: safeP,
        beadCount,
        gapWidth,
      }),
    [width, height, state, safeP, beadCount, gapWidth]
  );

  const gradCoreId = `mem-core-${uid}`;
  const topHeadFill = hl > 0 ? mix(cytosolColor, C.yellow, hl * 0.45) : cytosolColor;
  const botHeadFill = hl > 0 ? mix(lumenColor, C.yellow, hl * 0.45) : lumenColor;
  const tailStroke = rgba(C.ink, 0.48);

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Membrane Bilayer Segment (${state})`}
    >
      <defs>
        <linearGradient id={gradCoreId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={tint(topHeadFill, 0.84)} />
          <stop offset="50%" stopColor={tint(C.yellow, 0.78)} />
          <stop offset="100%" stopColor={tint(botHeadFill, 0.84)} />
        </linearGradient>
      </defs>

      {/* 双分子层疏水核心带阴影与填充 */}
      {geom.ribbonPaths.map((d, idx) => (
        <g key={`rib-${idx}`}>
          <path
            d={d}
            transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
            fill={rgba(C.ink, LIGHT.alpha)}
          />
          {hl > 0 && (
            <path
              d={d}
              fill="none"
              stroke={rgba(C.yellow, MEMBRANE_SEGMENT_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
              strokeWidth={LW.chain * 2.4}
              strokeLinejoin="round"
            />
          )}
          <path
            d={d}
            fill={`url(#${gradCoreId})`}
            stroke={C.ink}
            strokeWidth={LW.line}
            strokeLinejoin="round"
          />
        </g>
      ))}

      {/* 疏水双尾链 */}
      {geom.heads.map((h) => {
        const ux = h.ny;
        const uy = -h.nx;
        const sep = 5.5;
        return (
          <g key={`tails-${h.index}`}>
            <line
              x1={px(h.outerX - ux * sep)}
              y1={px(h.outerY - uy * sep)}
              x2={px(h.tailOuterEnd1.x)}
              y2={px(h.tailOuterEnd1.y)}
              stroke={tailStroke}
              strokeWidth={LW.thin}
              strokeLinecap="round"
            />
            <line
              x1={px(h.outerX + ux * sep)}
              y1={px(h.outerY + uy * sep)}
              x2={px(h.tailOuterEnd2.x)}
              y2={px(h.tailOuterEnd2.y)}
              stroke={tailStroke}
              strokeWidth={LW.thin}
              strokeLinecap="round"
            />
            <line
              x1={px(h.innerX - ux * sep)}
              y1={px(h.innerY - uy * sep)}
              x2={px(h.tailInnerEnd1.x)}
              y2={px(h.tailInnerEnd1.y)}
              stroke={tailStroke}
              strokeWidth={LW.thin}
              strokeLinecap="round"
            />
            <line
              x1={px(h.innerX + ux * sep)}
              y1={px(h.innerY + uy * sep)}
              x2={px(h.tailInnerEnd2.x)}
              y2={px(h.tailInnerEnd2.y)}
              stroke={tailStroke}
              strokeWidth={LW.thin}
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* 亲水头部极性外框线 */}
      {geom.outerStrokePaths.map((d, idx) => (
        <path
          key={`out-${idx}`}
          d={d}
          fill="none"
          stroke={topHeadFill}
          strokeWidth={LW.bold}
          strokeLinecap="round"
        />
      ))}
      {geom.innerStrokePaths.map((d, idx) => (
        <path
          key={`inn-${idx}`}
          d={d}
          fill="none"
          stroke={botHeadFill}
          strokeWidth={LW.bold}
          strokeLinecap="round"
        />
      ))}

      {/* 可选糖衣保护层（溶酶体膜内衬等） */}
      {glycoActive &&
        geom.heads.map((h) => {
          if (!h.hasGlycan) return null;
          const sx = h.innerX + h.nx * geom.headR;
          const sy = h.innerY + h.ny * geom.headR;
          const mx = sx + h.nx * 30;
          const my = sy + h.ny * 30;
          const tx = -h.ny;
          const ty = h.nx;
          const b1x = mx + h.nx * 24 + tx * 16;
          const b1y = my + h.ny * 24 + ty * 16;
          const b2x = mx + h.nx * 24 - tx * 16;
          const b2y = my + h.ny * 24 - ty * 16;
          return (
            <g key={`gly-${h.index}`}>
              <line
                x1={px(sx)}
                y1={px(sy)}
                x2={px(mx)}
                y2={px(my)}
                stroke={C.ink}
                strokeWidth={LW.line}
                strokeLinecap="round"
              />
              <line
                x1={px(mx)}
                y1={px(my)}
                x2={px(b1x)}
                y2={px(b1y)}
                stroke={C.ink}
                strokeWidth={LW.thin}
                strokeLinecap="round"
              />
              <line
                x1={px(mx)}
                y1={px(my)}
                x2={px(b2x)}
                y2={px(b2y)}
                stroke={C.ink}
                strokeWidth={LW.thin}
                strokeLinecap="round"
              />
              <circle cx={px(mx)} cy={px(my)} r={8} fill={C.yellow} stroke={C.ink} strokeWidth={LW.thin} />
              <rect
                x={px(b1x - 7)}
                y={px(b1y - 7)}
                width={14}
                height={14}
                rx={2}
                fill={C.purple}
                stroke={C.ink}
                strokeWidth={LW.hair}
              />
              <circle cx={px(b2x)} cy={px(b2y)} r={7} fill={C.teal} stroke={C.ink} strokeWidth={LW.hair} />
            </g>
          );
        })}

      {/* 磷脂亲水头部珠粒 */}
      {geom.heads.map((h) => (
        <g key={`hd-${h.index}`}>
          <circle
            cx={px(h.outerX)}
            cy={px(h.outerY)}
            r={geom.headR}
            fill={topHeadFill}
            stroke={C.ink}
            strokeWidth={hl > 0 ? LW.bold : LW.line}
          />
          <circle
            cx={px(h.outerX - geom.headR * 0.28)}
            cy={px(h.outerY - geom.headR * 0.28)}
            r={geom.headR * 0.22}
            fill={tint(topHeadFill, 0.55)}
          />
          <circle
            cx={px(h.innerX)}
            cy={px(h.innerY)}
            r={geom.headR}
            fill={botHeadFill}
            stroke={C.ink}
            strokeWidth={hl > 0 ? LW.bold : LW.line}
          />
          <circle
            cx={px(h.innerX - geom.headR * 0.28)}
            cy={px(h.innerY - geom.headR * 0.28)}
            r={geom.headR * 0.22}
            fill={tint(botHeadFill, 0.55)}
          />
        </g>
      ))}

      {/* pore-gap 通道预留缺口指示框 */}
      {state === 'pore-gap' && geom.gapWidth > 0 && (
        <rect
          x={px(geom.gapCenterX - geom.gapWidth * 0.44)}
          y={px(geom.cy - geom.bilayerHalf - 28)}
          width={px(geom.gapWidth * 0.88)}
          height={px(geom.bilayerHalf * 2 + 56)}
          rx={14}
          fill={rgba(C.yellow, 0.14)}
          stroke={C.red}
          strokeWidth={LW.line}
          strokeDasharray="10 6"
        />
      )}

      {/* 胞质面 / 外质面（腔面）极性标牌 */}
      {showPolarityLabels && (
        <g>
          <rect
            x={geom.xStart}
            y={geom.cy - geom.bilayerHalf - 76}
            width={142}
            height={34}
            rx={8}
            fill={topHeadFill}
            stroke={C.ink}
            strokeWidth={LW.thin}
          />
          <text
            x={geom.xStart + 71}
            y={geom.cy - geom.bilayerHalf - 53}
            textAnchor="middle"
            fill={C.white}
            fontFamily={FONT_MONO}
            fontSize={18}
            fontWeight={800}
          >
            Cytosol
          </text>

          <rect
            x={geom.xStart}
            y={geom.cy + geom.bilayerHalf + 42}
            width={142}
            height={34}
            rx={8}
            fill={botHeadFill}
            stroke={C.ink}
            strokeWidth={LW.thin}
          />
          <text
            x={geom.xStart + 71}
            y={geom.cy + geom.bilayerHalf + 65}
            textAnchor="middle"
            fill={C.white}
            fontFamily={FONT_MONO}
            fontSize={18}
            fontWeight={800}
          >
            Lumen / Exo
          </text>
        </g>
      )}
    </svg>
  );
};
