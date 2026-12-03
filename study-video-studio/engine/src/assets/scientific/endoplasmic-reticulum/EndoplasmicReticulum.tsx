import React, { useId, useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba, tint } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import {
  ENDOPLASMIC_RETICULUM_CONFIG,
  type EndoplasmicReticulumProps,
} from './endoplasmicReticulumConfig';
import { computeEndoplasmicReticulumGeometry } from './endoplasmicReticulumGeometry';

export const EndoplasmicReticulum: React.FC<EndoplasmicReticulumProps> = ({
  width = ENDOPLASMIC_RETICULUM_CONFIG.DEFAULT_WIDTH,
  height = ENDOPLASMIC_RETICULUM_CONFIG.DEFAULT_HEIGHT,
  state = 'combined',
  progress = 0,
  showLabels = true,
  showRibosomes = true,
  color = C.blue,
  opacity = 1,
}) => {
  const uid = useId();
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeEndoplasmicReticulumGeometry({
        width,
        height,
        state,
        progress: safeP,
      }),
    [width, height, state, safeP]
  );

  const gradRerId = `er-rer-${uid}`;
  const rerStroke =
    state === 'stressed' ? C.red : hl > 0 ? mix(color, C.yellow, hl * 0.45) : color;
  const serStroke =
    state === 'stressed' ? mix(C.teal, C.red, 0.35) : hl > 0 ? mix(C.teal, C.yellow, hl * 0.45) : C.teal;
  const strokeW = hl > 0 ? LW.slab : LW.bold;

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Endoplasmic Reticulum (${state})`}
    >
      <defs>
        <linearGradient id={gradRerId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={tint(rerStroke, 0.8)} />
          <stop offset="100%" stopColor={tint(rerStroke, 0.65)} />
        </linearGradient>
      </defs>

      {/* 核膜锚定弧 */}
      {geom.showNuclearAnchor && (
        <g>
          <path
            d={geom.nuclearPath}
            fill="none"
            stroke={C.purple}
            strokeWidth={LW.chain + 6}
            strokeLinecap="round"
          />
          <path
            d={geom.nuclearPath}
            fill="none"
            stroke={tint(C.purple, 0.72)}
            strokeWidth={LW.bold}
            strokeLinecap="round"
            strokeDasharray="24 14"
          />
        </g>
      )}

      {/* sER 光滑相互连通管网 */}
      {geom.showSer && (
        <g>
          {geom.serTubules.map((d, idx) => (
            <g key={`ser-${idx}`}>
              <path
                d={d}
                transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
                fill="none"
                stroke={rgba(C.ink, LIGHT.alpha)}
                strokeWidth={34}
                strokeLinecap="round"
              />
              {hl > 0 && (
                <path
                  d={d}
                  fill="none"
                  stroke={rgba(C.yellow, ENDOPLASMIC_RETICULUM_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
                  strokeWidth={48}
                  strokeLinecap="round"
                />
              )}
              <path
                d={d}
                fill="none"
                stroke={C.ink}
                strokeWidth={34}
                strokeLinecap="round"
              />
              <path
                d={d}
                fill="none"
                stroke={serStroke}
                strokeWidth={24}
                strokeLinecap="round"
              />
              <path
                d={d}
                fill="none"
                stroke={tint(serStroke, 0.76)}
                strokeWidth={12}
                strokeLinecap="round"
              />
            </g>
          ))}
          {geom.serJunctionNodes.map((n, idx) => (
            <circle
              key={`sj-${idx}`}
              cx={px(n.x)}
              cy={px(n.y)}
              r={n.r}
              fill={tint(serStroke, 0.72)}
              stroke={serStroke}
              strokeWidth={LW.bold}
            />
          ))}
        </g>
      )}

      {/* rER 扁平平行囊与连接桥 */}
      {geom.showRer && (
        <g>
          {geom.cisternae.map((c) => (
            <rect
              key={`csh-${c.index}`}
              x={px(c.x + LIGHT.dx)}
              y={px(c.y + LIGHT.dy)}
              width={px(c.w)}
              height={px(c.h)}
              rx={px(c.rx)}
              fill={rgba(C.ink, LIGHT.alpha)}
            />
          ))}
          {hl > 0 &&
            geom.cisternae.map((c) => (
              <rect
                key={`chl-${c.index}`}
                x={px(c.x)}
                y={px(c.y)}
                width={px(c.w)}
                height={px(c.h)}
                rx={px(c.rx)}
                fill="none"
                stroke={rgba(C.yellow, ENDOPLASMIC_RETICULUM_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
                strokeWidth={LW.chain * 1.8}
              />
            ))}
          {geom.bridges.map((b, idx) => (
            <rect
              key={`br-${idx}`}
              x={px(b.x)}
              y={px(b.y)}
              width={px(b.w)}
              height={px(b.h)}
              fill={tint(rerStroke, 0.74)}
              stroke={rerStroke}
              strokeWidth={LW.bold}
            />
          ))}
          {geom.cisternae.map((c) => (
            <rect
              key={`cis-${c.index}`}
              x={px(c.x)}
              y={px(c.y)}
              width={px(c.w)}
              height={px(c.h)}
              rx={px(c.rx)}
              fill={`url(#${gradRerId})`}
              stroke={rerStroke}
              strokeWidth={strokeW}
            />
          ))}

          {/* 附着核糖体 */}
          {showRibosomes &&
            geom.ribosomes.map((rb, idx) => (
              <circle
                key={`erb-${idx}`}
                cx={px(rb.x)}
                cy={px(rb.y)}
                r={rb.r}
                fill={C.ink}
                stroke={C.paper}
                strokeWidth={LW.thin}
              />
            ))}
        </g>
      )}

      {/* stressed 腔内错折叠蛋白积聚提示 */}
      {state === 'stressed' && (
        <g>
          {geom.stressTangles.map((t, idx) => (
            <g key={`st-${idx}`}>
              <circle
                cx={px(t.cx)}
                cy={px(t.cy)}
                r={36}
                fill={rgba(C.yellow, 0.32)}
                stroke={C.red}
                strokeWidth={LW.thin}
                strokeDasharray="6 4"
              />
              <path
                d={t.path}
                fill="none"
                stroke={C.red}
                strokeWidth={LW.bold}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}
        </g>
      )}

      {/* 标识 */}
      {showLabels && (
        <g>
          {geom.showRer && (
            <g>
              <rect
                x={geom.cisternae[0].x + 20}
                y={geom.cisternae[0].y - 84}
                width={196}
                height={40}
                rx={10}
                fill={rerStroke}
              />
              <text
                x={geom.cisternae[0].x + 118}
                y={geom.cisternae[0].y - 57}
                textAnchor="middle"
                fill={C.white}
                fontFamily={FONT_EN}
                fontSize={22}
                fontWeight={800}
              >
                Rough ER (rER)
              </text>
            </g>
          )}
          {geom.showSer && (
            <g>
              <rect
                x={state === 'sER-only' ? geom.cx - 100 : 1210}
                y={geom.cy - 285}
                width={216}
                height={40}
                rx={10}
                fill={serStroke}
              />
              <text
                x={state === 'sER-only' ? geom.cx + 8 : 1318}
                y={geom.cy - 258}
                textAnchor="middle"
                fill={C.white}
                fontFamily={FONT_EN}
                fontSize={22}
                fontWeight={800}
              >
                Smooth ER (sER)
              </text>
            </g>
          )}
          <text
            x={geom.cx}
            y={geom.cy + 345}
            textAnchor="middle"
            fill={state === 'stressed' ? C.red : C.ink}
            fontFamily={FONT_MONO}
            fontSize={20}
            fontWeight={800}
          >
            {state === 'stressed' ? 'ER Stress · Misfolded Accumulation' : `Endoplasmic Reticulum · ${state}`}
          </text>
        </g>
      )}
    </svg>
  );
};
