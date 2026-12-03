import React, { useId, useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba, shade, tint } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import { ngon, pointsToPath } from '../../../lib/geometry';
import {
  PROTEASOME_26S_CONFIG,
  type Proteasome26SProps,
} from './proteasome26SConfig';
import { computeProteasome26SGeometry } from './proteasome26SGeometry';

export const Proteasome26S: React.FC<Proteasome26SProps> = ({
  width = PROTEASOME_26S_CONFIG.DEFAULT_WIDTH,
  height = PROTEASOME_26S_CONFIG.DEFAULT_HEIGHT,
  state = 'idle',
  highlightPart = 'none',
  cutaway = true,
  progress = 0,
  showLabels = true,
  color = C.blue,
  opacity = 1,
}) => {
  const uid = useId();
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeProteasome26SGeometry({
        width,
        height,
        state,
        progress: safeP,
      }),
    [width, height, state, safeP]
  );

  const grad20sId = `prot26-20s-${uid}`;
  const hl19S = hl > 0 && (highlightPart === 'none' || highlightPart === '19S') ? hl : 0;
  const hl20S = hl > 0 && (highlightPart === 'none' || highlightPart === '20S') ? hl : 0;
  const hlSites =
    state === 'cleaving' || highlightPart === 'active-sites' ? Math.max(0.55, safeP) : 0;

  const capFill = hl19S > 0 ? mix(C.purple, C.yellow, hl19S * 0.45) : C.purple;
  const alphaFill = hl20S > 0 ? mix(color, C.yellow, hl20S * 0.45) : color;
  const betaFill = hl20S > 0 ? mix(C.teal, C.yellow, hl20S * 0.45) : C.teal;

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`26S Proteasome (${state})`}
    >
      <defs>
        <linearGradient id={grad20sId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={C.white} stopOpacity="0.18" />
          <stop offset="50%" stopColor={C.white} stopOpacity="0" />
          <stop offset="100%" stopColor={C.ink} stopOpacity="0.18" />
        </linearGradient>
      </defs>

      {/* 上下 19S 调节颗粒帽 */}
      {[geom.topCapPath, geom.botCapPath].map((capD, idx) => (
        <g key={`cap-${idx}`}>
          <path
            d={capD}
            transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
            fill={rgba(C.ink, LIGHT.alpha)}
          />
          {hl19S > 0 && (
            <path
              d={capD}
              fill="none"
              stroke={rgba(C.yellow, PROTEASOME_26S_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl19S)}
              strokeWidth={LW.chain * 2}
              strokeLinejoin="round"
            />
          )}
          <path
            d={capD}
            fill={capFill}
            stroke={C.ink}
            strokeWidth={hl19S > 0 ? LW.slab : LW.bold}
            strokeLinejoin="round"
          />
        </g>
      ))}

      {/* 19S AAA+ ATPase 基底六聚体环 */}
      {[geom.topAtpaseRect, geom.botAtpaseRect].map((r, idx) => (
        <rect
          key={`atp-${idx}`}
          x={px(r.x)}
          y={px(r.y)}
          width={px(r.w)}
          height={px(r.h)}
          rx={10}
          fill={state === 'unfolding' ? C.yellow : tint(C.yellow, 0.28)}
          stroke={C.ink}
          strokeWidth={LW.bold}
        />
      ))}

      {/* 20S 核心颗粒四环（α-β-β-α） */}
      {geom.coreRings.map((ring) => {
        const fill = ring.kind === 'alpha' ? alphaFill : betaFill;
        return (
          <g key={`ring-${ring.index}`}>
            <rect
              x={px(ring.x + LIGHT.dx)}
              y={px(ring.y + LIGHT.dy)}
              width={px(ring.w)}
              height={px(ring.h)}
              rx={16}
              fill={rgba(C.ink, LIGHT.alpha)}
            />
            {hl20S > 0 && (
              <rect
                x={px(ring.x)}
                y={px(ring.y)}
                width={px(ring.w)}
                height={px(ring.h)}
                rx={16}
                fill="none"
                stroke={rgba(C.yellow, PROTEASOME_26S_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl20S)}
                strokeWidth={LW.chain * 1.8}
              />
            )}
            <rect
              x={px(ring.x)}
              y={px(ring.y)}
              width={px(ring.w)}
              height={px(ring.h)}
              rx={16}
              fill={fill}
              stroke={C.ink}
              strokeWidth={hl20S > 0 ? LW.slab : LW.bold}
            />
            <rect
              x={px(ring.x)}
              y={px(ring.y)}
              width={px(ring.w)}
              height={px(ring.h)}
              rx={16}
              fill={`url(#${grad20sId})`}
            />
          </g>
        );
      })}

      {/* 20S 中央水解腔剖面与 β 催化活性位点 */}
      {cutaway && (
        <g>
          <rect
            x={px(geom.chamberRect.x)}
            y={px(geom.chamberRect.y)}
            width={px(geom.chamberRect.w)}
            height={px(geom.chamberRect.h)}
            rx={18}
            fill={C.paper}
            stroke={C.ink}
            strokeWidth={LW.line}
          />
          {geom.activeBlades.map((bl, idx) => (
            <polygon
              key={`bl-${idx}`}
              points={bl.points}
              fill={hlSites > 0 ? C.red : shade(C.red, 0.15)}
              stroke={C.ink}
              strokeWidth={LW.thin}
              strokeLinejoin="round"
            />
          ))}
        </g>
      )}

      {/* recognizing 状态：19S 多聚泛素（Ub）识别泊位 */}
      {state === 'recognizing' && (
        <g>
          {[0, 1, 2].map((u) => {
            const ux = geom.ubDockPos.x - u * 26;
            const uy = geom.ubDockPos.y - u * 34;
            const hex = pointsToPath(ngon(ux, uy, 19, 6, Math.PI / 6), true);
            return (
              <path
                key={`ub-${u}`}
                d={hex}
                fill={C.yellow}
                stroke={C.red}
                strokeWidth={LW.line}
                strokeLinejoin="round"
              />
            );
          })}
        </g>
      )}

      {/* unfolding / cleaving 内部去折叠底物肽线 */}
      {(state === 'unfolding' || state === 'cleaving') && (
        <line
          x1={geom.cx}
          y1={geom.coreRings[0].y - 160}
          x2={geom.cx}
          y2={px(geom.threadEndY)}
          stroke={C.yellow}
          strokeWidth={LW.heavy}
          strokeLinecap="round"
        />
      )}

      {/* cleaving 状态：底部排出的短肽切割碎片 */}
      {state === 'cleaving' && (
        <g>
          {[-42, 0, 42].map((dx, idx) => (
            <rect
              key={`frag-${idx}`}
              x={px(geom.cx + dx - 12)}
              y={px(geom.cleaveDropY + (idx % 2) * 18)}
              width={24}
              height={14}
              rx={5}
              fill={idx === 1 ? C.red : C.yellow}
              stroke={C.ink}
              strokeWidth={LW.thin}
            />
          ))}
        </g>
      )}

      {/* 标签 */}
      {showLabels && (
        <g>
          <text
            x={geom.cx + 225}
            y={geom.topAtpaseRect.y - 44}
            fill={C.purple}
            fontFamily={FONT_EN}
            fontSize={24}
            fontWeight={800}
          >
            19S Cap (Ub / ATPase)
          </text>
          <text
            x={geom.cx + 225}
            y={geom.cy + 8}
            fill={C.blue}
            fontFamily={FONT_EN}
            fontSize={24}
            fontWeight={800}
          >
            20S Core (α-β-β-α)
          </text>
          <text
            x={geom.cx + 225}
            y={geom.botAtpaseRect.y + 84}
            fill={C.purple}
            fontFamily={FONT_EN}
            fontSize={24}
            fontWeight={800}
          >
            19S Cap
          </text>
          <text
            x={geom.cx}
            y={144}
            textAnchor="middle"
            fill={C.ink}
            fontFamily={FONT_MONO}
            fontSize={22}
            fontWeight={800}
          >
            {`26S Proteasome · ${state}`}
          </text>
        </g>
      )}
    </svg>
  );
};
