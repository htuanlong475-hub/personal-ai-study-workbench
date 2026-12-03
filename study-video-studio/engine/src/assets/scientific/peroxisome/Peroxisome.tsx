import React, { useId, useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba, shade, tint } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import {
  PEROXISOME_CONFIG,
  type PeroxisomeProps,
} from './peroxisomeConfig';
import { computePeroxisomeGeometry } from './peroxisomeGeometry';

export const Peroxisome: React.FC<PeroxisomeProps> = ({
  width = PEROXISOME_CONFIG.DEFAULT_WIDTH,
  height = PEROXISOME_CONFIG.DEFAULT_HEIGHT,
  state = 'cutaway',
  progress = 0,
  showLabels = true,
  color = C.teal,
  opacity = 1,
}) => {
  const uid = useId();
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computePeroxisomeGeometry({
        width,
        height,
        state,
        progress: safeP,
      }),
    [width, height, state, safeP]
  );

  const gradBodyId = `perox-body-${uid}`;
  const clipCoreId = `perox-core-${uid}`;

  const memStroke = hl > 0 ? mix(color, C.yellow, hl * 0.45) : color;
  const strokeW = hl > 0 ? LW.slab : LW.heavy;
  const isOpen = state !== 'intact';

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Peroxisome (${state})`}
    >
      <defs>
        <linearGradient id={gradBodyId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={isOpen ? tint(memStroke, 0.86) : tint(memStroke, 0.22)} />
          <stop offset="100%" stopColor={isOpen ? C.paper : shade(memStroke, 0.16)} />
        </linearGradient>
        <clipPath id={clipCoreId}>
          <path d={geom.corePath} />
        </clipPath>
      </defs>

      {/* 阴影 */}
      <circle
        cx={geom.cx + LIGHT.dx}
        cy={geom.cy + LIGHT.dy}
        r={geom.r}
        fill={rgba(C.ink, LIGHT.alpha)}
      />

      {/* 高亮外发光 */}
      {hl > 0 && (
        <circle
          cx={geom.cx}
          cy={geom.cy}
          r={geom.r + 12}
          fill="none"
          stroke={rgba(C.yellow, PEROXISOME_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
          strokeWidth={LW.chain * 2}
        />
      )}

      {/* 单层膜（无糖衣内衬、无质子泵，中性内腔） */}
      <circle
        cx={geom.cx}
        cy={geom.cy}
        r={geom.r}
        fill={`url(#${gradBodyId})`}
        stroke={C.ink}
        strokeWidth={strokeW + 4}
      />
      <circle
        cx={geom.cx}
        cy={geom.cy}
        r={geom.r}
        fill="none"
        stroke={memStroke}
        strokeWidth={strokeW}
      />

      {/* 标志性晶格状晶体核心（intact 下半透轮廓可见，剖面下完全清晰） */}
      <g opacity={isOpen ? 1 : 0.24}>
        <path
          d={geom.corePath}
          fill={tint(C.blue, 0.72)}
          stroke={C.ink}
          strokeWidth={LW.bold}
          strokeLinejoin="round"
        />
        <g clipPath={`url(#${clipCoreId})`}>
          {geom.latticeLines.map((ln, idx) => (
            <line
              key={`lat-${idx}`}
              x1={px(ln.x1)}
              y1={px(ln.y1)}
              x2={px(ln.x2)}
              y2={px(ln.y2)}
              stroke={C.blue}
              strokeWidth={LW.thin}
            />
          ))}
        </g>
        <path
          d={geom.corePath}
          fill="none"
          stroke={C.ink}
          strokeWidth={LW.bold}
          strokeLinejoin="round"
        />
      </g>

      {/* 剖面态内部双酶与中性 pH 7.0 标识 */}
      {isOpen && (
        <g>
          {/* 氧化酶（产 H2O2） */}
          <rect
            x={geom.oxidasePos.x - 44}
            y={geom.oxidasePos.y - 24}
            width={88}
            height={48}
            rx={12}
            fill={C.yellow}
            stroke={C.ink}
            strokeWidth={LW.line}
          />
          <text
            x={geom.oxidasePos.x}
            y={geom.oxidasePos.y + 7}
            textAnchor="middle"
            fill={C.ink}
            fontFamily={FONT_MONO}
            fontSize={16}
            fontWeight={800}
          >
            Oxidase
          </text>

          {/* 过氧化氢酶（分解 H2O2） */}
          <rect
            x={geom.catalasePos.x - 46}
            y={geom.catalasePos.y - 24}
            width={92}
            height={48}
            rx={12}
            fill={C.teal}
            stroke={C.ink}
            strokeWidth={LW.line}
          />
          <text
            x={geom.catalasePos.x}
            y={geom.catalasePos.y + 7}
            textAnchor="middle"
            fill={C.white}
            fontFamily={FONT_MONO}
            fontSize={16}
            fontWeight={800}
          >
            Catalase
          </text>

          {/* 双酶耦合活性循环 */}
          {state === 'coupling-active' && (
            <g>
              <path
                d={geom.couplingArcTop}
                fill="none"
                stroke={C.red}
                strokeWidth={LW.bold}
                strokeLinecap="round"
              />
              <path
                d={geom.couplingArcBot}
                fill="none"
                stroke={C.teal}
                strokeWidth={LW.bold}
                strokeDasharray="10 6"
                strokeLinecap="round"
              />
              <circle
                cx={px(geom.pulseTopPos.x)}
                cy={px(geom.pulseTopPos.y)}
                r={12}
                fill={C.red}
                stroke={C.ink}
                strokeWidth={LW.thin}
              />
              <circle
                cx={px(geom.pulseBotPos.x)}
                cy={px(geom.pulseBotPos.y)}
                r={10}
                fill={C.teal}
                stroke={C.ink}
                strokeWidth={LW.thin}
              />
              {showLabels && (
                <g>
                  <text
                    x={geom.cx}
                    y={geom.cy - 178}
                    textAnchor="middle"
                    fill={C.red}
                    fontFamily={FONT_MONO}
                    fontSize={18}
                    fontWeight={800}
                  >
                    H₂O₂
                  </text>
                  <text
                    x={geom.cx}
                    y={geom.cy - 78}
                    textAnchor="middle"
                    fill={C.teal}
                    fontFamily={FONT_MONO}
                    fontSize={16}
                    fontWeight={800}
                  >
                    O₂ / H₂O
                  </text>
                </g>
              )}
            </g>
          )}

          {/* 中性 pH 7.0 徽章 */}
          <rect
            x={geom.cx - 56}
            y={geom.cy + geom.r - 82}
            width={112}
            height={36}
            rx={10}
            fill={C.teal}
            stroke={C.ink}
            strokeWidth={LW.thin}
          />
          <text
            x={geom.cx}
            y={geom.cy + geom.r - 57}
            textAnchor="middle"
            fill={C.white}
            fontFamily={FONT_MONO}
            fontSize={20}
            fontWeight={800}
          >
            pH 7.0
          </text>
        </g>
      )}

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
            Peroxisome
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
            {`Crystalline Core · Single Membrane · ${state}`}
          </text>
        </g>
      )}
    </svg>
  );
};
