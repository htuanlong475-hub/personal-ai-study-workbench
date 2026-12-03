import React, { useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import {
  SNARE_PAIR_CONFIG,
  type SnarePairProps,
} from './snarePairConfig';
import { computeSnarePairGeometry } from './snarePairGeometry';

export const SnarePair: React.FC<SnarePairProps> = ({
  width = SNARE_PAIR_CONFIG.DEFAULT_WIDTH,
  height = SNARE_PAIR_CONFIG.DEFAULT_HEIGHT,
  state = 'separated',
  progress = 0,
  showLabels = true,
  showMembranes = true,
  color = C.teal,
  opacity = 1,
}) => {
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeSnarePairGeometry({
        width,
        height,
        state,
        progress: safeP,
      }),
    [width, height, state, safeP]
  );

  const vColor = hl > 0 ? mix(color, C.yellow, hl * 0.48) : color;
  const tColorA = hl > 0 ? mix(C.red, C.yellow, hl * 0.48) : C.red;
  const tColorB = hl > 0 ? mix(C.yellow, C.white, hl * 0.25) : C.yellow;
  const strokeW = hl > 0 ? LW.chain + 2 : LW.slab;

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`SNARE Protein Pair (${state})`}
    >
      {/* 囊泡膜（上）与靶膜（下） */}
      {showMembranes && (
        <g>
          <path
            d={geom.vesicleArcPath}
            fill="none"
            stroke={C.blue}
            strokeWidth={LW.chain + 4}
            strokeLinecap="round"
          />
          <rect
            x={geom.cx - SNARE_PAIR_CONFIG.MEMBRANE_W * 0.5}
            y={geom.targetBarY}
            width={SNARE_PAIR_CONFIG.MEMBRANE_W}
            height={28}
            rx={14}
            fill={C.purple}
            stroke={C.ink}
            strokeWidth={LW.line}
          />
        </g>
      )}

      {/* tethered 引导虚线框 */}
      {state === 'tethered' && (
        <rect
          x={geom.cx - 118}
          y={geom.cy - 68}
          width={236}
          height={136}
          rx={18}
          fill={rgba(C.yellow, 0.14)}
          stroke={C.ink}
          strokeWidth={LW.line}
          strokeDasharray="10 6"
        />
      )}

      {/* 高亮外发光 */}
      {hl > 0 && (
        <g
          fill="none"
          stroke={rgba(C.yellow, SNARE_PAIR_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
          strokeWidth={LW.chain * 2}
          strokeLinecap="round"
        >
          <path d={geom.vSnarePath} />
          <path d={geom.tSnarePathA} />
          <path d={geom.tSnarePathB} />
        </g>
      )}

      {/* 阴影 */}
      <g transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`} opacity={LIGHT.alpha} fill="none" stroke={C.ink} strokeWidth={strokeW} strokeLinecap="round">
        <path d={geom.vSnarePath} />
        <path d={geom.tSnarePathA} />
        <path d={geom.tSnarePathB} />
      </g>

      {/* v-SNARE 螺旋（含轮廓） */}
      <path d={geom.vSnarePath} fill="none" stroke={C.ink} strokeWidth={strokeW + 6} strokeLinecap="round" />
      <path d={geom.vSnarePath} fill="none" stroke={vColor} strokeWidth={strokeW} strokeLinecap="round" />

      {/* t-SNARE 双螺旋（Syntaxin / SNAP-25） */}
      <path d={geom.tSnarePathB} fill="none" stroke={C.ink} strokeWidth={strokeW + 4} strokeLinecap="round" />
      <path d={geom.tSnarePathB} fill="none" stroke={tColorB} strokeWidth={strokeW - 2} strokeLinecap="round" />

      <path d={geom.tSnarePathA} fill="none" stroke={C.ink} strokeWidth={strokeW + 6} strokeLinecap="round" />
      <path d={geom.tSnarePathA} fill="none" stroke={tColorA} strokeWidth={strokeW} strokeLinecap="round" />

      {/* 跨膜锚定底座 */}
      <circle cx={geom.cx - 56} cy={geom.vesicleY - 4} r={14} fill={vColor} stroke={C.ink} strokeWidth={LW.line} />
      <circle cx={geom.cx + 48} cy={geom.targetBarY + 6} r={14} fill={tColorA} stroke={C.ink} strokeWidth={LW.line} />
      <circle cx={geom.cx + 88} cy={geom.targetBarY + 6} r={14} fill={tColorB} stroke={C.ink} strokeWidth={LW.line} />

      {/* zipped 拉链锁扣环 */}
      {state === 'zipped' && (
        <g>
          <rect
            x={geom.cx - 72}
            y={geom.cy - 28}
            width={144}
            height={56}
            rx={16}
            fill={rgba(C.yellow, 0.25)}
            stroke={C.yellow}
            strokeWidth={LW.heavy}
          />
          {geom.zipClasps.map((c, idx) => (
            <circle
              key={`zc-${idx}`}
              cx={px(c.x)}
              cy={px(c.y)}
              r={9}
              fill={C.yellow}
              stroke={C.ink}
              strokeWidth={LW.thin}
            />
          ))}
        </g>
      )}

      {/* 标签 */}
      {showLabels && (
        <g>
          <rect x={geom.cx - 280} y={geom.vesicleY - 12} width={132} height={36} rx={8} fill={vColor} stroke={C.ink} strokeWidth={LW.thin} />
          <text
            x={geom.cx - 214}
            y={geom.vesicleY + 13}
            textAnchor="middle"
            fill={C.white}
            fontFamily={FONT_MONO}
            fontSize={19}
            fontWeight={800}
          >
            v-SNARE
          </text>

          <rect x={geom.cx + 150} y={geom.targetBarY - 44} width={132} height={36} rx={8} fill={tColorA} stroke={C.ink} strokeWidth={LW.thin} />
          <text
            x={geom.cx + 216}
            y={geom.targetBarY - 19}
            textAnchor="middle"
            fill={C.white}
            fontFamily={FONT_MONO}
            fontSize={19}
            fontWeight={800}
          >
            t-SNARE
          </text>

          <text
            x={geom.cx}
            y={geom.targetBarY + 84}
            textAnchor="middle"
            fill={C.ink}
            fontFamily={FONT_EN}
            fontSize={22}
            fontWeight={800}
          >
            {state === 'zipped' ? 'trans-SNARE Complex (Zipped)' : `SNARE Pair · ${state}`}
          </text>
        </g>
      )}
    </svg>
  );
};
