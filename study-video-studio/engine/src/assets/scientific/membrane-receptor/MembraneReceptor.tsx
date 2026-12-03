import React, { useId, useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba, shade, tint } from '../../../lib/color';
import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import {
  MEMBRANE_RECEPTOR_CONFIG,
  type MembraneReceptorProps,
} from './membraneReceptorConfig';
import { computeMembraneReceptorGeometry } from './membraneReceptorGeometry';

export const MembraneReceptor: React.FC<MembraneReceptorProps> = ({
  width = MEMBRANE_RECEPTOR_CONFIG.DEFAULT_WIDTH,
  height = MEMBRANE_RECEPTOR_CONFIG.DEFAULT_HEIGHT,
  variant = 'srp-r',
  state = 'empty',
  progress = 0,
  showLabels = true,
  showMembraneBar = true,
  ligandLabel,
  color,
  opacity = 1,
}) => {
  const uid = useId();
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeMembraneReceptorGeometry({
        width,
        height,
        variant,
        state,
        progress: safeP,
      }),
    [width, height, variant, state, safeP]
  );

  const defaultFill =
    variant === 'srp-r'
      ? C.teal
      : variant === 'kdel-r'
      ? C.purple
      : variant === 'm6p-r'
      ? C.blue
      : variant === 'endocytic'
      ? C.teal
      : C.red;

  const baseFill = color ?? defaultFill;
  const bodyFill = hl > 0 ? mix(baseFill, C.yellow, hl * 0.45) : baseFill;
  const strokeW = hl > 0 ? LW.slab : LW.bold;
  const bHalf = MEMBRANE_RECEPTOR_CONFIG.BILAYER_HALF;
  const gradBodyId = `rec-body-${uid}`;
  const activeLigand = ligandLabel ?? geom.defaultLigandLabel;
  const bindEase = easeInOutQuad(safeP);

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Membrane Receptor ${geom.defaultLabel} (${state})`}
    >
      <defs>
        <linearGradient id={gradBodyId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={tint(bodyFill, 0.16)} />
          <stop offset="100%" stopColor={shade(bodyFill, 0.16)} />
        </linearGradient>
      </defs>

      {/* 所在膜双分子层支撑带 */}
      {showMembraneBar && (
        <g>
          <rect
            x={geom.cx - MEMBRANE_RECEPTOR_CONFIG.MEMBRANE_SPAN * 0.5}
            y={geom.cy - bHalf}
            width={MEMBRANE_RECEPTOR_CONFIG.MEMBRANE_SPAN}
            height={bHalf * 2}
            rx={16}
            fill={tint(C.paperDim, 0.42)}
            stroke={C.ink}
            strokeWidth={LW.line}
          />
          <line
            x1={geom.cx - MEMBRANE_RECEPTOR_CONFIG.MEMBRANE_SPAN * 0.5 + 16}
            y1={geom.cy - bHalf}
            x2={geom.cx + MEMBRANE_RECEPTOR_CONFIG.MEMBRANE_SPAN * 0.5 - 16}
            y2={geom.cy - bHalf}
            stroke={C.blue}
            strokeWidth={LW.bold}
            strokeLinecap="round"
          />
          <line
            x1={geom.cx - MEMBRANE_RECEPTOR_CONFIG.MEMBRANE_SPAN * 0.5 + 16}
            y1={geom.cy + bHalf}
            x2={geom.cx + MEMBRANE_RECEPTOR_CONFIG.MEMBRANE_SPAN * 0.5 - 16}
            y2={geom.cy + bHalf}
            stroke={C.teal}
            strokeWidth={LW.bold}
            strokeLinecap="round"
          />
        </g>
      )}

      {/* 单体或二聚体受体 */}
      {geom.monomers.map((m, idx) => {
        const ligandApproach = state === 'bound' ? lerp(52, 0, bindEase) * (geom.pocketOnTop ? -1 : 1) : 0;
        const lx = m.ligandPos.x;
        const ly = m.ligandPos.y + ligandApproach;
        return (
          <g key={`mon-${idx}`}>
            {/* 阴影 */}
            <g transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`} opacity={LIGHT.alpha}>
              <path d={m.tmStemPath} fill={C.ink} />
              <path d={m.ectodomainPath} fill={C.ink} />
              <path d={m.cytosolicPath} fill={C.ink} />
            </g>

            {/* 高亮外发光 */}
            {hl > 0 && (
              <g fill="none" stroke={rgba(C.yellow, MEMBRANE_RECEPTOR_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)} strokeWidth={LW.chain * 1.8} strokeLinejoin="round">
                <path d={m.tmStemPath} />
                <path d={m.ectodomainPath} />
                <path d={m.cytosolicPath} />
              </g>
            )}

            {/* 跨膜段与两端结构域 */}
            <path
              d={m.tmStemPath}
              fill={shade(bodyFill, 0.22)}
              stroke={C.ink}
              strokeWidth={strokeW}
              strokeLinejoin="round"
            />
            <path
              d={m.cytosolicPath}
              fill={tint(bodyFill, 0.22)}
              stroke={C.ink}
              strokeWidth={strokeW}
              strokeLinejoin="round"
            />
            <path
              d={m.ectodomainPath}
              fill={`url(#${gradBodyId})`}
              stroke={C.ink}
              strokeWidth={strokeW}
              strokeLinejoin="round"
            />

            {/* empty 空位虚线提示 */}
            {state === 'empty' && (
              <circle
                cx={px(m.ligandPos.x)}
                cy={px(m.ligandPos.y)}
                r={26}
                fill={rgba(C.paper, 0.72)}
                stroke={C.ink}
                strokeWidth={LW.thin}
                strokeDasharray="6 5"
              />
            )}

            {/* bound 结合态配体徽章 */}
            {state === 'bound' && (
              <g>
                <circle
                  cx={px(lx)}
                  cy={px(ly)}
                  r={36}
                  fill="none"
                  stroke={rgba(C.yellow, 0.68)}
                  strokeWidth={LW.bold}
                />
                <circle
                  cx={px(lx)}
                  cy={px(ly)}
                  r={28}
                  fill={C.yellow}
                  stroke={C.ink}
                  strokeWidth={LW.bold}
                />
                {showLabels && (
                  <text
                    x={px(lx)}
                    y={px(ly + 7)}
                    textAnchor="middle"
                    fill={C.ink}
                    fontFamily={FONT_MONO}
                    fontSize={16}
                    fontWeight={800}
                  >
                    {activeLigand}
                  </text>
                )}
              </g>
            )}
          </g>
        );
      })}

      {/* dimerized 二聚体交互激活桥梁 */}
      {state === 'dimerized' && geom.monomers.length === 2 && (
        <g>
          <line
            x1={px(geom.monomers[0].cx + 30)}
            y1={px(geom.dimerBridgeY)}
            x2={px(geom.monomers[1].cx - 30)}
            y2={px(geom.dimerBridgeY)}
            stroke={C.yellow}
            strokeWidth={LW.slab}
            strokeLinecap="round"
          />
          <circle
            cx={px(geom.cx)}
            cy={px(geom.dimerBridgeY)}
            r={16}
            fill={C.red}
            stroke={C.ink}
            strokeWidth={LW.line}
          />
        </g>
      )}

      {/* cleaved 膜内酶切位点（S1P/S2P 切离转录因子段） */}
      {state === 'cleaved' && geom.cleaveLineY !== null && (
        <g>
          <line
            x1={px(geom.cx - 120)}
            y1={px(geom.cleaveLineY - bHalf - 16)}
            x2={px(geom.cx + 120)}
            y2={px(geom.cleaveLineY - bHalf - 16)}
            stroke={C.red}
            strokeWidth={LW.heavy}
            strokeDasharray="12 8"
            strokeLinecap="round"
          />
          {showLabels && (
            <rect
              x={geom.cx + 126}
              y={geom.cleaveLineY - bHalf - 34}
              width={118}
              height={34}
              rx={8}
              fill={C.red}
            />
          )}
          {showLabels && (
            <text
              x={geom.cx + 185}
              y={geom.cleaveLineY - bHalf - 11}
              textAnchor="middle"
              fill={C.white}
              fontFamily={FONT_MONO}
              fontSize={17}
              fontWeight={800}
            >
              CLEAVED
            </text>
          )}
        </g>
      )}

      {/* 型号与状态标签 */}
      {showLabels && (
        <g>
          <rect
            x={geom.cx - 112}
            y={geom.cy + bHalf + 196}
            width={224}
            height={42}
            rx={10}
            fill={C.ink}
          />
          <text
            x={geom.cx}
            y={geom.cy + bHalf + 225}
            textAnchor="middle"
            fill={C.paper}
            fontFamily={FONT_EN}
            fontSize={22}
            fontWeight={800}
          >
            {geom.defaultLabel} · {state}
          </text>
        </g>
      )}
    </svg>
  );
};
