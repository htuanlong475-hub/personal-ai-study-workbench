import React, { useId, useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba, shade, tint } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import {
  LYSOSOME_CONFIG,
  type LysosomeProps,
} from './lysosomeConfig';
import { computeLysosomeGeometry } from './lysosomeGeometry';

export const Lysosome: React.FC<LysosomeProps> = ({
  width = LYSOSOME_CONFIG.DEFAULT_WIDTH,
  height = LYSOSOME_CONFIG.DEFAULT_HEIGHT,
  state = 'primary',
  cutaway = true,
  progress = 0,
  showLabels = true,
  color,
  opacity = 1,
}) => {
  const uid = useId();
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeLysosomeGeometry({
        width,
        height,
        state,
        progress: safeP,
      }),
    [width, height, state, safeP]
  );

  const gradLumenId = `lyso-lumen-${uid}`;
  const baseMem = color ?? mix(C.purple, C.red, 0.38);
  const memStroke = hl > 0 ? mix(baseMem, C.yellow, hl * 0.45) : baseMem;
  const lumenBase = state === 'residual' ? shade(C.paperDim, 0.14) : tint(C.red, 0.85);
  const strokeW = hl > 0 ? LW.slab : LW.heavy;

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Lysosome (${state})`}
    >
      <defs>
        <linearGradient id={gradLumenId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={cutaway ? lumenBase : tint(memStroke, 0.18)} />
          <stop offset="100%" stopColor={cutaway ? tint(C.yellow, 0.78) : shade(memStroke, 0.18)} />
        </linearGradient>
      </defs>

      {/* 阴影 */}
      <path
        d={geom.outerPath}
        transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
        fill={rgba(C.ink, LIGHT.alpha)}
      />

      {/* 高亮外发光 */}
      {hl > 0 && (
        <path
          d={geom.outerPath}
          fill="none"
          stroke={rgba(C.yellow, LYSOSOME_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
          strokeWidth={LW.chain * 2}
        />
      )}

      {/* 单层膜主体外壳 */}
      <path
        d={geom.outerPath}
        fill={`url(#${gradLumenId})`}
        stroke={C.ink}
        strokeWidth={strokeW + 4}
        strokeLinejoin="round"
      />
      <path
        d={geom.outerPath}
        fill="none"
        stroke={memStroke}
        strokeWidth={strokeW}
        strokeLinejoin="round"
      />

      {cutaway && (
        <g>
          {/* 膜内壁高糖基化糖衣保护层 */}
          {geom.glycoTicks.map((tk, idx) => (
            <g key={`gly-${idx}`}>
              <line
                x1={px(tk.x1)}
                y1={px(tk.y1)}
                x2={px(tk.x2)}
                y2={px(tk.y2)}
                stroke={C.yellow}
                strokeWidth={LW.line}
                strokeLinecap="round"
              />
              <circle
                cx={px(tk.x2)}
                cy={px(tk.y2)}
                r={5.5}
                fill={C.teal}
                stroke={C.ink}
                strokeWidth={LW.hair}
              />
            </g>
          ))}

          {/* 酸性水解酶群（Pacman 扇形几何酶） */}
          {geom.hydrolases.map((enz, idx) => {
            if (state === 'residual' && idx > 1) return null;
            const r = enz.r;
            return (
              <g
                key={`enz-${idx}`}
                transform={`translate(${px(enz.x)}, ${px(enz.y)}) rotate(${px(enz.rotDeg)})`}
              >
                <path
                  d={`M 0 0 L ${px(r * 0.86)} ${px(-r * 0.5)} A ${r} ${r} 0 1 0 ${px(r * 0.86)} ${px(r * 0.5)} Z`}
                  fill={idx % 2 === 0 ? C.red : C.purple}
                  stroke={C.ink}
                  strokeWidth={LW.thin}
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

          {/* 不同功能态内部底物内容物 */}
          {state === 'secondary-hetero' && (
            <g>
              <circle
                cx={geom.cx + 42}
                cy={geom.cy - 22}
                r={68}
                fill={rgba(C.blue, 0.22)}
                stroke={C.blue}
                strokeWidth={LW.bold}
                strokeDasharray="10 6"
              />
              <rect x={geom.cx + 12} y={geom.cy - 44} width={36} height={36} rx={6} fill={C.blue} stroke={C.ink} strokeWidth={LW.thin} />
              <polygon points={`${geom.cx + 58},${geom.cy - 34} ${geom.cx + 90},${geom.cy + 14} ${geom.cx + 36},${geom.cy + 14}`} fill={C.yellow} stroke={C.ink} strokeWidth={LW.thin} />
            </g>
          )}

          {state === 'secondary-auto' && (
            <g>
              <circle
                cx={geom.cx}
                cy={geom.cy}
                r={74}
                fill={rgba(C.teal, 0.2)}
                stroke={C.teal}
                strokeWidth={LW.bold}
                strokeDasharray="12 6"
              />
              <rect
                x={geom.cx - 46}
                y={geom.cy - 26}
                width={92}
                height={52}
                rx={24}
                fill={tint(C.red, 0.45)}
                stroke={C.ink}
                strokeWidth={LW.line}
              />
              <path
                d={`M ${geom.cx - 30} ${geom.cy} H ${geom.cx - 12} V ${geom.cy - 14} H ${geom.cx + 8} V ${geom.cy + 14} H ${geom.cx + 28}`}
                fill="none"
                stroke={C.ink}
                strokeWidth={LW.thin}
              />
            </g>
          )}

          {state === 'residual' && (
            <g>
              <polygon
                points={`${geom.cx - 42},${geom.cy - 36} ${geom.cx + 14},${geom.cy - 54} ${geom.cx + 48},${geom.cy - 10} ${geom.cx + 10},${geom.cy + 36} ${geom.cx - 48},${geom.cy + 18}`}
                fill={C.ink}
              />
              <polygon
                points={`${geom.cx + 34},${geom.cy + 18} ${geom.cx + 86},${geom.cy + 8} ${geom.cx + 76},${geom.cy + 62} ${geom.cx + 26},${geom.cy + 56}`}
                fill={shade(C.purple, 0.35)}
                stroke={C.ink}
                strokeWidth={LW.thin}
              />
            </g>
          )}

          {state === 'invaginating' && (
            <circle
              cx={px(geom.invaginationDropPos.x)}
              cy={px(geom.invaginationDropPos.y)}
              r={26}
              fill={C.teal}
              stroke={C.ink}
              strokeWidth={LW.line}
            />
          )}

          {/* 酸性 pH 5.0 徽章 */}
          <rect
            x={geom.cx - 56}
            y={geom.cy + geom.r - 88}
            width={112}
            height={36}
            rx={10}
            fill={C.red}
            stroke={C.ink}
            strokeWidth={LW.thin}
          />
          <text
            x={geom.cx}
            y={geom.cy + geom.r - 63}
            textAnchor="middle"
            fill={C.white}
            fontFamily={FONT_MONO}
            fontSize={20}
            fontWeight={800}
          >
            pH 5.0
          </text>
        </g>
      )}

      {/* V 型质子泵（H+-ATPase）刻度 */}
      {geom.pumps.map((pm, idx) => (
        <g
          key={`pm-${idx}`}
          transform={`translate(${px(pm.x)}, ${px(pm.y)}) rotate(${px(pm.angleDeg)})`}
        >
          <rect
            x={-16}
            y={-18}
            width={32}
            height={36}
            rx={6}
            fill={C.blue}
            stroke={C.ink}
            strokeWidth={LW.line}
          />
          {cutaway && (
            <line
              x1={10}
              y1={0}
              x2={-28}
              y2={0}
              stroke={C.yellow}
              strokeWidth={LW.line}
              strokeLinecap="round"
            />
          )}
        </g>
      ))}

      {/* 标签 */}
      {showLabels && (
        <g>
          <rect
            x={geom.cx - 122}
            y={geom.cy - geom.r - 78}
            width={244}
            height={42}
            rx={10}
            fill={C.ink}
          />
          <text
            x={geom.cx}
            y={geom.cy - geom.r - 50}
            textAnchor="middle"
            fill={C.paper}
            fontFamily={FONT_EN}
            fontSize={22}
            fontWeight={800}
          >
            Lysosome
          </text>
          <text
            x={geom.cx}
            y={geom.cy + geom.r + 64}
            textAnchor="middle"
            fill={C.ink}
            fontFamily={FONT_MONO}
            fontSize={20}
            fontWeight={700}
          >
            {`Single Membrane · H+-Pump · ${state}`}
          </text>
        </g>
      )}
    </svg>
  );
};
