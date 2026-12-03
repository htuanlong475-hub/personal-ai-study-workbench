import React, { useId, useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba, shade, tint } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import {
  GOLGI_APPARATUS_CONFIG,
  type GolgiApparatusProps,
  type GolgiCompartment,
} from './golgiApparatusConfig';
import { computeGolgiApparatusGeometry } from './golgiApparatusGeometry';

export const GolgiApparatus: React.FC<GolgiApparatusProps> = ({
  width = GOLGI_APPARATUS_CONFIG.DEFAULT_WIDTH,
  height = GOLGI_APPARATUS_CONFIG.DEFAULT_HEIGHT,
  state = 'idle',
  activeCompartment = 'none',
  progress = 0,
  showLabels = true,
  showBuddingVesicles = true,
  color,
  opacity = 1,
}) => {
  const uid = useId();
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeGolgiApparatusGeometry({
        width,
        height,
        state,
        activeCompartment,
        progress: safeP,
      }),
    [width, height, state, activeCompartment, safeP]
  );

  const gradId = `golgi-grad-${uid}`;
  const compartmentColor = (id: GolgiCompartment): string => {
    if (color) return color;
    if (id === 'CGN') return tint(C.teal, 0.14);
    if (id === 'cis') return C.teal;
    if (id === 'medial') return C.blue;
    if (id === 'trans') return mix(C.blue, C.purple, 0.52);
    return C.purple;
  };

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Golgi Apparatus (${state})`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={C.white} stopOpacity="0.24" />
          <stop offset="100%" stopColor={C.ink} stopOpacity="0.12" />
        </linearGradient>
      </defs>

      {/* TGN 三条分选出口分支（在 tgn-sorting 或 TGN 高亮时点亮） */}
      {geom.tgnExitBranches.map((br, idx) => {
        const branchActive = state === 'tgn-sorting' || geom.resolvedActive === 'TGN';
        const brColor = idx === 0 ? C.teal : idx === 1 ? C.blue : C.red;
        return (
          <g key={`tgn-br-${idx}`} opacity={branchActive ? 1 : 0.45}>
            <path
              d={br.path}
              fill="none"
              stroke={brColor}
              strokeWidth={branchActive ? LW.heavy : LW.line}
              strokeDasharray={branchActive ? undefined : '10 6'}
              strokeLinecap="round"
            />
            <circle
              cx={px(br.tipX)}
              cy={px(br.tipY)}
              r={branchActive ? 22 : 16}
              fill={branchActive ? brColor : tint(brColor, 0.65)}
              stroke={C.ink}
              strokeWidth={LW.line}
            />
            {showLabels && branchActive && (
              <text
                x={px(br.tipX)}
                y={px(br.tipY - 34)}
                textAnchor="middle"
                fill={brColor}
                fontFamily={FONT_MONO}
                fontSize={18}
                fontWeight={800}
              >
                {br.tag}
              </text>
            )}
          </g>
        );
      })}

      {/* 5 个极性区室扁平囊 */}
      {geom.cisternae.map((c) => {
        const isSel = geom.resolvedActive === c.id;
        const base = compartmentColor(c.id);
        const fill =
          hl > 0
            ? mix(base, C.yellow, hl * 0.42)
            : isSel
            ? mix(base, C.yellow, 0.45 * Math.max(0.45, safeP))
            : base;
        const strokeW = hl > 0 || isSel ? LW.slab : LW.bold;

        return (
          <g key={c.id}>
            <path
              d={c.path}
              transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
              fill={rgba(C.ink, LIGHT.alpha)}
            />
            {(hl > 0 || isSel) && (
              <path
                d={c.path}
                fill="none"
                stroke={rgba(
                  C.yellow,
                  GOLGI_APPARATUS_CONFIG.HIGHLIGHT_GLOW_OPACITY * (hl > 0 ? hl : Math.max(0.55, safeP))
                )}
                strokeWidth={LW.chain * 2}
                strokeLinejoin="round"
              />
            )}
            <path
              d={c.path}
              fill={fill}
              stroke={C.ink}
              strokeWidth={strokeW}
              strokeLinejoin="round"
            />
            <path d={c.path} fill={`url(#${gradId})`} />

            {showBuddingVesicles && (
              <g>
                <circle
                  cx={px(c.leftBud.x)}
                  cy={px(c.leftBud.y)}
                  r={c.leftBud.r}
                  fill={tint(fill, 0.28)}
                  stroke={C.ink}
                  strokeWidth={LW.line}
                />
                <circle
                  cx={px(c.rightBud.x)}
                  cy={px(c.rightBud.y)}
                  r={c.rightBud.r}
                  fill={tint(fill, 0.28)}
                  stroke={C.ink}
                  strokeWidth={LW.line}
                />
              </g>
            )}

            {showLabels && (
              <g>
                <rect
                  x={c.leftBud.x - 148}
                  y={c.y - 18}
                  width={98}
                  height={36}
                  rx={8}
                  fill={isSel ? C.yellow : C.ink}
                />
                <text
                  x={c.leftBud.x - 99}
                  y={c.y + 7}
                  textAnchor="middle"
                  fill={isSel ? C.ink : C.paper}
                  fontFamily={FONT_MONO}
                  fontSize={20}
                  fontWeight={800}
                >
                  {c.label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* 极性方向标尺（cis → trans） */}
      {showLabels && (
        <g>
          <line
            x1={geom.cx + 550}
            y1={geom.cy + 215}
            x2={geom.cx + 550}
            y2={geom.cy - 215}
            stroke={shade(C.ink, 0)}
            strokeWidth={LW.bold}
            strokeLinecap="round"
          />
          <polygon
            points={`${px(geom.cx + 550)},${px(geom.cy - 240)} ${px(geom.cx + 534)},${px(geom.cy - 206)} ${px(geom.cx + 566)},${px(geom.cy - 206)}`}
            fill={C.ink}
          />
          <text
            x={geom.cx + 580}
            y={geom.cy + 210}
            fill={C.teal}
            fontFamily={FONT_EN}
            fontSize={20}
            fontWeight={800}
          >
            ER-facing (Cis)
          </text>
          <text
            x={geom.cx + 580}
            y={geom.cy - 210}
            fill={C.purple}
            fontFamily={FONT_EN}
            fontSize={20}
            fontWeight={800}
          >
            Exit Face (Trans)
          </text>
        </g>
      )}
    </svg>
  );
};
