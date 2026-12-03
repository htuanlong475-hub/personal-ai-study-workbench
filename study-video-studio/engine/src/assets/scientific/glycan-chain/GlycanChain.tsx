import React, { useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import { ngon, pointsToPath } from '../../../lib/geometry';
import {
  GLYCAN_CHAIN_CONFIG,
  type GlycanChainProps,
  type MonosaccharideKind,
} from './glycanChainConfig';
import { computeGlycanChainGeometry } from './glycanChainGeometry';

function renderSugarSymbol(
  kind: MonosaccharideKind,
  x: number,
  y: number,
  r: number,
  hl: number,
  highlighted?: boolean
): React.ReactNode {
  const rawFill =
    kind === 'GlcNAc' || kind === 'Glc'
      ? C.blue
      : kind === 'Man'
      ? C.teal
      : kind === 'Gal' || kind === 'GalNAc'
      ? C.yellow
      : kind === 'Sialic'
      ? C.purple
      : kind === 'Fuc'
      ? C.red
      : C.yellow;

  const fill = hl > 0 ? mix(rawFill, C.yellow, hl * 0.45) : rawFill;
  const stroke = highlighted ? C.red : C.ink;
  const sw = highlighted || hl > 0 ? LW.heavy : LW.bold;

  if (kind === 'GlcNAc' || kind === 'GalNAc') {
    return (
      <rect
        x={px(x - r * 0.88)}
        y={px(y - r * 0.88)}
        width={px(r * 1.76)}
        height={px(r * 1.76)}
        rx={4}
        fill={fill}
        stroke={stroke}
        strokeWidth={sw}
      />
    );
  }
  if (kind === 'Sialic') {
    const dia = pointsToPath(ngon(x, y, r * 1.15, 4, 0), true);
    return <path d={dia} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />;
  }
  if (kind === 'Fuc') {
    const tri = pointsToPath(ngon(x, y, r * 1.15, 3, -Math.PI / 2), true);
    return <path d={tri} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />;
  }
  if (kind === 'P') {
    return (
      <g>
        {highlighted && (
          <circle
            cx={px(x)}
            cy={px(y)}
            r={r + 12}
            fill="none"
            stroke={rgba(C.yellow, 0.72)}
            strokeWidth={LW.heavy}
          />
        )}
        <circle cx={px(x)} cy={px(y)} r={r * 0.96} fill={C.yellow} stroke={C.red} strokeWidth={LW.heavy} />
        <text
          x={px(x)}
          y={px(y + 8)}
          textAnchor="middle"
          fill={C.red}
          fontFamily={FONT_MONO}
          fontSize={24}
          fontWeight={900}
        >
          P
        </text>
      </g>
    );
  }
  return <circle cx={px(x)} cy={px(y)} r={r} fill={fill} stroke={stroke} strokeWidth={sw} />;
}

export const GlycanChain: React.FC<GlycanChainProps> = ({
  width = GLYCAN_CHAIN_CONFIG.DEFAULT_WIDTH,
  height = GLYCAN_CHAIN_CONFIG.DEFAULT_HEIGHT,
  state = 'precursor-n',
  progress = 0,
  showLegend = true,
  showLinkageAnchor = true,
  opacity = 1,
}) => {
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeGlycanChainGeometry({
        width,
        height,
        state,
        progress: safeP,
      }),
    [width, height, state, safeP]
  );

  const legendItems: Array<{ kind: MonosaccharideKind; name: string }> = [
    { kind: 'GlcNAc', name: 'GlcNAc' },
    { kind: 'Man', name: 'Man' },
    { kind: 'Gal', name: 'Gal' },
    { kind: 'Sialic', name: 'Sialic' },
    { kind: 'Fuc', name: 'Fuc' },
    { kind: 'P', name: 'M6P' },
  ];

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Glycan Chain (${state})`}
    >
      {/* 顶部标题 */}
      <rect x={geom.cx - 245} y={144} width={490} height={42} rx={10} fill={C.ink} />
      <text
        x={geom.cx}
        y={173}
        textAnchor="middle"
        fill={C.paper}
        fontFamily={FONT_EN}
        fontSize={21}
        fontWeight={800}
      >
        {geom.stateLabel}
      </text>

      {/* Asn / Ser-Thr 肽链残基挂接桩 */}
      {showLinkageAnchor && (
        <g>
          <line
            x1={geom.anchorPos.x - 180}
            y1={geom.anchorPos.y}
            x2={geom.anchorPos.x + 180}
            y2={geom.anchorPos.y}
            stroke={C.ink}
            strokeWidth={LW.slab}
            strokeLinecap="round"
          />
          {geom.nodes.length > 0 && state !== 'cleaved' && (
            <line
              x1={geom.anchorPos.x}
              y1={geom.anchorPos.y}
              x2={geom.nodes[0].x}
              y2={geom.nodes[0].y}
              stroke={C.ink}
              strokeWidth={LW.bold}
            />
          )}
          <rect
            x={geom.anchorPos.x - 62}
            y={geom.anchorPos.y - 22}
            width={124}
            height={44}
            rx={10}
            fill={C.paper}
            stroke={C.ink}
            strokeWidth={LW.bold}
          />
          <text
            x={geom.anchorPos.x}
            y={geom.anchorPos.y + 8}
            textAnchor="middle"
            fill={C.ink}
            fontFamily={FONT_MONO}
            fontSize={20}
            fontWeight={800}
          >
            {geom.anchorLabel}
          </text>
        </g>
      )}

      {/* cleaved 脱糖基切断虚线 */}
      {geom.cleaveLineY !== null && (
        <line
          x1={geom.cx - 120}
          y1={px(geom.cleaveLineY)}
          x2={geom.cx + 120}
          y2={px(geom.cleaveLineY)}
          stroke={C.red}
          strokeWidth={LW.heavy}
          strokeDasharray="12 8"
          strokeLinecap="round"
        />
      )}

      {/* 糖苷键连线 */}
      {geom.edges.map((e, idx) => (
        <line
          key={`ge-${idx}`}
          x1={px(e.fromX)}
          y1={px(e.fromY)}
          x2={px(e.toX)}
          y2={px(e.toY)}
          stroke={C.ink}
          strokeWidth={LW.bold}
          strokeDasharray={e.dashed ? '8 6' : undefined}
          opacity={e.opacity}
          strokeLinecap="round"
        />
      ))}

      {/* 单糖几何图元 */}
      {geom.nodes.map((node) => (
        <g key={node.id} opacity={node.opacity}>
          <g transform={`translate(${LIGHT.dx * 0.55}, ${LIGHT.dy * 0.55})`} opacity={LIGHT.alpha}>
            <circle cx={px(node.x)} cy={px(node.y)} r={node.r} fill={C.ink} />
          </g>
          {hl > 0 && (
            <circle
              cx={px(node.x)}
              cy={px(node.y)}
              r={node.r + 12}
              fill="none"
              stroke={rgba(C.yellow, GLYCAN_CHAIN_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
              strokeWidth={LW.heavy}
            />
          )}
          {renderSugarSymbol(node.kind, node.x, node.y, node.r, hl, node.highlighted)}
        </g>
      ))}

      {/* 底部标准单糖几何图例栏 */}
      {showLegend && (
        <g>
          <rect
            x={geom.cx - 540}
            y={836}
            width={1080}
            height={54}
            rx={12}
            fill={C.paper}
            stroke={C.ink}
            strokeWidth={LW.line}
          />
          {legendItems.map((item, idx) => {
            const lx = geom.cx - 455 + idx * 176;
            const ly = 863;
            return (
              <g key={item.kind}>
                {renderSugarSymbol(item.kind, lx, ly, 15, 0, false)}
                <text
                  x={lx + 24}
                  y={ly + 7}
                  fill={C.ink}
                  fontFamily={FONT_MONO}
                  fontSize={18}
                  fontWeight={800}
                >
                  {item.name}
                </text>
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
};
