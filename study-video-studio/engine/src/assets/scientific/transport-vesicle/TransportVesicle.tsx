import React, { useId, useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba, shade, tint } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import { ngon, pointsToPath } from '../../../lib/geometry';
import {
  TRANSPORT_VESICLE_CONFIG,
  type TransportVesicleProps,
} from './transportVesicleConfig';
import { computeTransportVesicleGeometry } from './transportVesicleGeometry';

export const TransportVesicle: React.FC<TransportVesicleProps> = ({
  width = TRANSPORT_VESICLE_CONFIG.DEFAULT_WIDTH,
  height = TRANSPORT_VESICLE_CONFIG.DEFAULT_HEIGHT,
  state = 'coated',
  coat = 'COPII',
  membraneLayers = 1,
  ribosomeStudded = false,
  cargoCount = 3,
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
      computeTransportVesicleGeometry({
        width,
        height,
        state,
        coat,
        membraneLayers,
        ribosomeStudded,
        cargoCount,
        progress: safeP,
      }),
    [width, height, state, coat, membraneLayers, ribosomeStudded, cargoCount, safeP]
  );

  const gradLumenId = `ves-lumen-${uid}`;
  const memColor = hl > 0 ? mix(color, C.yellow, hl * 0.45) : color;
  const coatColor =
    coat === 'COPII'
      ? C.teal
      : coat === 'COPI'
      ? C.purple
      : coat === 'clathrin'
      ? C.red
      : C.yellow;
  const strokeW = hl > 0 ? LW.slab : LW.bold;

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Transport Vesicle (${coat}, ${state})`}
    >
      <defs>
        <linearGradient id={gradLumenId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={C.paper} />
          <stop offset="100%" stopColor={tint(memColor, 0.78)} />
        </linearGradient>
      </defs>

      {/* budding 供体母膜切面 */}
      {state === 'budding' && geom.budMembranePath && (
        <path
          d={geom.budMembranePath}
          fill="none"
          stroke={memColor}
          strokeWidth={LW.chain}
          strokeLinecap="round"
        />
      )}

      {/* docking 靶膜锚定线与 v-SNARE 探针 */}
      {state === 'docking' && (
        <g>
          <line
            x1={geom.cx - 420}
            y1={geom.dockTargetY}
            x2={geom.cx + 420}
            y2={geom.dockTargetY}
            stroke={C.purple}
            strokeWidth={LW.chain}
            strokeLinecap="round"
          />
          <line
            x1={geom.cx}
            y1={geom.cy + geom.outerR}
            x2={geom.vSnareTip.x}
            y2={geom.vSnareTip.y}
            stroke={C.teal}
            strokeWidth={LW.heavy}
            strokeLinecap="round"
          />
          <circle
            cx={geom.vSnareTip.x}
            cy={geom.vSnareTip.y}
            r={12}
            fill={C.yellow}
            stroke={C.ink}
            strokeWidth={LW.line}
          />
          <line
            x1={geom.vSnareTip.x}
            y1={geom.vSnareTip.y + 12}
            x2={geom.cx}
            y2={geom.dockTargetY - 10}
            stroke={C.red}
            strokeWidth={LW.line}
            strokeDasharray="8 6"
          />
        </g>
      )}

      {/* 囊泡阴影 */}
      <circle
        cx={geom.cx + LIGHT.dx}
        cy={geom.cy + LIGHT.dy}
        r={geom.outerR}
        fill={rgba(C.ink, LIGHT.alpha)}
      />

      {/* 高亮外发光 */}
      {hl > 0 && (
        <circle
          cx={geom.cx}
          cy={geom.cy}
          r={geom.outerR + 12}
          fill="none"
          stroke={rgba(C.yellow, TRANSPORT_VESICLE_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
          strokeWidth={LW.chain * 2}
        />
      )}

      {/* 外膜与内腔 */}
      <circle
        cx={geom.cx}
        cy={geom.cy}
        r={geom.outerR}
        fill={`url(#${gradLumenId})`}
        stroke={C.ink}
        strokeWidth={strokeW}
      />
      <circle
        cx={geom.cx}
        cy={geom.cy}
        r={geom.outerR - 9}
        fill="none"
        stroke={memColor}
        strokeWidth={LW.heavy}
      />

      {/* 双层膜自噬泡内环 */}
      {membraneLayers === 2 && (
        <circle
          cx={geom.cx}
          cy={geom.cy}
          r={geom.innerR}
          fill="none"
          stroke={shade(memColor, 0.16)}
          strokeWidth={LW.bold}
          strokeDasharray="16 6"
        />
      )}

      {/* 腔内货物几何图形 */}
      {geom.cargos.map((item) => {
        const fill =
          item.index % 3 === 0 ? C.yellow : item.index % 3 === 1 ? C.teal : C.red;
        if (item.kind === 'triangle') {
          const tri = pointsToPath(ngon(item.x, item.y, item.r * 1.15, 3, -Math.PI / 2), true);
          return (
            <path
              key={`cg-${item.index}`}
              d={tri}
              fill={fill}
              stroke={C.ink}
              strokeWidth={LW.line}
              strokeLinejoin="round"
            />
          );
        }
        if (item.kind === 'square') {
          return (
            <rect
              key={`cg-${item.index}`}
              x={px(item.x - item.r * 0.85)}
              y={px(item.y - item.r * 0.85)}
              width={px(item.r * 1.7)}
              height={px(item.r * 1.7)}
              rx={5}
              fill={fill}
              stroke={C.ink}
              strokeWidth={LW.line}
            />
          );
        }
        return (
          <circle
            key={`cg-${item.index}`}
            cx={px(item.x)}
            cy={px(item.y)}
            r={item.r}
            fill={fill}
            stroke={C.ink}
            strokeWidth={LW.line}
          />
        );
      })}

      {/* 糙面微粒体核糖体附着颗粒 */}
      {ribosomeStudded &&
        geom.ribosomeNodes.map((rb, idx) => (
          <g key={`rb-${idx}`}>
            <circle
              cx={px(rb.x)}
              cy={px(rb.y)}
              r={rb.r}
              fill={C.ink}
              stroke={C.paper}
              strokeWidth={LW.thin}
            />
            <circle cx={px(rb.x - 4)} cy={px(rb.y - 4)} r={4} fill={C.yellow} />
          </g>
        ))}

      {/* 外周包被蛋白笼（COPII / COPI / clathrin / retromer） */}
      {geom.coatOpacity > 0 && (
        <g opacity={geom.coatOpacity}>
          {geom.coatSegments.map((seg) => (
            <g key={`ct-${seg.index}`}>
              <line
                x1={px(seg.x1)}
                y1={px(seg.y1)}
                x2={px(seg.x2)}
                y2={px(seg.y2)}
                stroke={coatColor}
                strokeWidth={coat === 'retromer' ? LW.slab + 2 : LW.heavy + 2}
                strokeLinecap="round"
              />
              {coat === 'clathrin' && (
                <line
                  x1={px(seg.nodeX)}
                  y1={px(seg.nodeY)}
                  x2={px(seg.nodeX + seg.nx * 24)}
                  y2={px(seg.nodeY + seg.ny * 24)}
                  stroke={coatColor}
                  strokeWidth={LW.bold}
                  strokeLinecap="round"
                />
              )}
              {(coat === 'COPII' || coat === 'COPI') && (
                <rect
                  x={px(seg.nodeX - 10)}
                  y={px(seg.nodeY - 10)}
                  width={20}
                  height={20}
                  rx={coat === 'COPII' ? 10 : 3}
                  fill={coatColor}
                  stroke={C.ink}
                  strokeWidth={LW.thin}
                />
              )}
            </g>
          ))}
        </g>
      )}

      {/* 标识 */}
      {showLabels && (
        <g>
          <rect
            x={geom.cx - 122}
            y={geom.cy - geom.outerR - 92}
            width={244}
            height={42}
            rx={10}
            fill={C.ink}
          />
          <text
            x={geom.cx}
            y={geom.cy - geom.outerR - 63}
            textAnchor="middle"
            fill={C.paper}
            fontFamily={FONT_EN}
            fontSize={22}
            fontWeight={800}
          >
            {coat === 'none' ? 'Bare Vesicle' : `${coat} Vesicle`}
          </text>
          <text
            x={geom.cx}
            y={geom.cy + geom.outerR + 128}
            textAnchor="middle"
            fill={C.ink}
            fontFamily={FONT_MONO}
            fontSize={19}
            fontWeight={700}
          >
            {`${membraneLayers}x Membrane${ribosomeStudded ? ' + Ribosomes' : ''} · ${state}`}
          </text>
        </g>
      )}
    </svg>
  );
};
