import React, { useId, useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba, tint } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import {
  CELL_FRAME_CONFIG,
  type CellFrameProps,
} from './cellFrameConfig';
import { computeCellFrameGeometry } from './cellFrameGeometry';

export const CellFrame: React.FC<CellFrameProps> = ({
  width = CELL_FRAME_CONFIG.DEFAULT_WIDTH,
  height = CELL_FRAME_CONFIG.DEFAULT_HEIGHT,
  state = 'cytoplasm',
  progress = 0,
  showNucleus = true,
  showOrganelleZones,
  showCytoskeleton,
  showLabels = true,
  color = C.blue,
  opacity = 1,
}) => {
  const uid = useId();
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeCellFrameGeometry({
        width,
        height,
        state,
        progress: safeP,
      }),
    [width, height, state, safeP]
  );

  const gradCytoId = `cell-cyto-${uid}`;
  const clipCellId = `cell-clip-${uid}`;

  const pmColor = hl > 0 ? mix(color, C.yellow, hl * 0.45) : color;
  const strokeW = hl > 0 ? LW.slab : LW.heavy;
  const renderOrganelles = showOrganelleZones ?? state !== 'cytosol-only';
  const renderSkeleton = showCytoskeleton ?? state === 'with-cytoskeleton';

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Eukaryotic Cell Frame (${state})`}
    >
      <defs>
        <linearGradient id={gradCytoId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={tint(C.teal, state === 'cytosol-only' ? 0.78 : 0.88)} />
          <stop offset="100%" stopColor={C.paper} />
        </linearGradient>
        <clipPath id={clipCellId}>
          <rect
            x={geom.cellX}
            y={geom.cellY}
            width={geom.cellW}
            height={geom.cellH}
            rx={geom.cellRx}
          />
        </clipPath>
      </defs>

      {state === 'corner-pm-zoom' ? (
        <g>
          {/* 局部质膜放大视角：胞外基质 vs 细胞质弧面 */}
          <path d={geom.cornerCytosolFillPath} fill={`url(#${gradCytoId})`} />
          <path
            d={geom.cornerPmArcPath}
            transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
            fill="none"
            stroke={rgba(C.ink, LIGHT.alpha)}
            strokeWidth={34}
            strokeLinecap="round"
          />
          <path
            d={geom.cornerPmArcPath}
            fill="none"
            stroke={pmColor}
            strokeWidth={30}
            strokeLinecap="round"
          />
          <path
            d={geom.cornerPmArcPath}
            fill="none"
            stroke={C.teal}
            strokeWidth={10}
            strokeDasharray="18 14"
            strokeLinecap="round"
          />

          {showNucleus && (
            <g>
              <path
                d={geom.cornerNucleusArcPath}
                fill={tint(C.purple, 0.78)}
                stroke={C.purple}
                strokeWidth={LW.chain}
              />
              {showLabels && (
                <text
                  x={145}
                  y={930}
                  fill={C.purple}
                  fontFamily={FONT_EN}
                  fontSize={28}
                  fontWeight={800}
                >
                  Nucleus
                </text>
              )}
            </g>
          )}

          {showLabels && (
            <g>
              <text
                x={1420}
                y={220}
                fill={C.ink}
                fontFamily={FONT_EN}
                fontSize={26}
                fontWeight={800}
              >
                Extracellular Space
              </text>
              <text
                x={820}
                y={660}
                fill={C.teal}
                fontFamily={FONT_EN}
                fontSize={30}
                fontWeight={800}
              >
                Cytoplasm / Cytosol Staging Zone
              </text>
            </g>
          )}
        </g>
      ) : (
        <g>
          {/* 细胞质膜外框阴影 */}
          <rect
            x={geom.cellX + LIGHT.dx}
            y={geom.cellY + LIGHT.dy}
            width={geom.cellW}
            height={geom.cellH}
            rx={geom.cellRx}
            fill={rgba(C.ink, LIGHT.alpha)}
          />
          {hl > 0 && (
            <rect
              x={geom.cellX}
              y={geom.cellY}
              width={geom.cellW}
              height={geom.cellH}
              rx={geom.cellRx}
              fill="none"
              stroke={rgba(C.yellow, CELL_FRAME_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
              strokeWidth={LW.chain * 2.2}
            />
          )}

          {/* 细胞质基质（Cytosol）底色层 */}
          <rect
            x={geom.cellX}
            y={geom.cellY}
            width={geom.cellW}
            height={geom.cellH}
            rx={geom.cellRx}
            fill={`url(#${gradCytoId})`}
            stroke={C.ink}
            strokeWidth={strokeW + 4}
          />
          <rect
            x={geom.cellX + 12}
            y={geom.cellY + 12}
            width={geom.cellW - 24}
            height={geom.cellH - 24}
            rx={geom.cellRx - 10}
            fill="none"
            stroke={pmColor}
            strokeWidth={LW.bold}
          />

          <g clipPath={`url(#${clipCellId})`}>
            {/* 细胞骨架有序网架层（with-cytoskeleton） */}
            {renderSkeleton && (
              <g opacity={0.85}>
                <path
                  d={geom.corticalMeshPath}
                  fill="none"
                  stroke={tint(C.teal, 0.35)}
                  strokeWidth={LW.line}
                  strokeDasharray="16 10"
                />
                {geom.cytoskeletonSpokes.map((sp, idx) => (
                  <line
                    key={`mt-${idx}`}
                    x1={px(sp.x1)}
                    y1={px(sp.y1)}
                    x2={px(sp.x2)}
                    y2={px(sp.y2)}
                    stroke={C.teal}
                    strokeWidth={LW.line}
                    strokeLinecap="round"
                  />
                ))}
                <circle
                  cx={px(geom.nucleusCx + 275)}
                  cy={px(geom.nucleusCy - 45)}
                  r={18}
                  fill={C.yellow}
                  stroke={C.ink}
                  strokeWidth={LW.line}
                />
              </g>
            )}

            {/* 细胞器占位轮廓（cytoplasm 包含细胞器；cytosol-only 淡出细胞器强调液态基质） */}
            <g opacity={renderOrganelles ? geom.organelleFade : 0.14}>
              {/* 示意 ER 弧囊 */}
              {[0, 1, 2].map((i) => (
                <rect
                  key={`org-er-${i}`}
                  x={geom.nucleusCx + geom.nucleusR + 36}
                  y={geom.cy - 140 + i * 74}
                  width={230 - i * 24}
                  height={42}
                  rx={20}
                  fill={tint(C.blue, 0.65)}
                  stroke={C.blue}
                  strokeWidth={LW.line}
                  strokeDasharray={state === 'cytosol-only' ? '10 6' : undefined}
                />
              ))}
              {/* 示意 Golgi */}
              {[0, 1, 2].map((i) => (
                <rect
                  key={`org-gol-${i}`}
                  x={geom.cx + 240}
                  y={geom.cy - 180 + i * 52}
                  width={240 - i * 20}
                  height={32}
                  rx={16}
                  fill={tint(C.purple, 0.68)}
                  stroke={C.purple}
                  strokeWidth={LW.line}
                  strokeDasharray={state === 'cytosol-only' ? '10 6' : undefined}
                />
              ))}
              {/* 示意 Lysosome & Peroxisome */}
              <circle
                cx={geom.cx + 420}
                cy={geom.cy + 145}
                r={58}
                fill={tint(C.red, 0.72)}
                stroke={C.red}
                strokeWidth={LW.line}
                strokeDasharray={state === 'cytosol-only' ? '10 6' : undefined}
              />
              <circle
                cx={geom.cx + 220}
                cy={geom.cy + 210}
                r={52}
                fill={tint(C.teal, 0.72)}
                stroke={C.teal}
                strokeWidth={LW.line}
                strokeDasharray={state === 'cytosol-only' ? '10 6' : undefined}
              />
            </g>

            {/* 细胞核排除区（Nucleus） */}
            {showNucleus && (
              <g>
                <circle
                  cx={geom.nucleusCx}
                  cy={geom.nucleusCy}
                  r={geom.nucleusR}
                  fill={tint(C.purple, 0.8)}
                  stroke={C.purple}
                  strokeWidth={LW.chain}
                />
                <circle
                  cx={geom.nucleusCx}
                  cy={geom.nucleusCy}
                  r={geom.nucleusR - 14}
                  fill="none"
                  stroke={C.ink}
                  strokeWidth={LW.line}
                  strokeDasharray="36 16"
                />
                {geom.nuclearPoreGaps.map((pt, idx) => (
                  <circle
                    key={`np-${idx}`}
                    cx={px(pt.x)}
                    cy={px(pt.y)}
                    r={11}
                    fill={C.yellow}
                    stroke={C.ink}
                    strokeWidth={LW.thin}
                  />
                ))}
                {showLabels && (
                  <g>
                    <text
                      x={geom.nucleusCx}
                      y={geom.nucleusCy - 6}
                      textAnchor="middle"
                      fill={C.purple}
                      fontFamily={FONT_EN}
                      fontSize={30}
                      fontWeight={800}
                    >
                      Nucleus
                    </text>
                    <text
                      x={geom.nucleusCx}
                      y={geom.nucleusCy + 28}
                      textAnchor="middle"
                      fill={C.ink}
                      fontFamily={FONT_MONO}
                      fontSize={18}
                      fontWeight={700}
                    >
                      (Excluded from Cytoplasm)
                    </text>
                  </g>
                )}
              </g>
            )}
          </g>

          {/* 标签 */}
          {showLabels && (
            <g>
              <rect
                x={geom.cx - 210}
                y={geom.cellY - 58}
                width={420}
                height={44}
                rx={10}
                fill={C.ink}
              />
              <text
                x={geom.cx}
                y={geom.cellY - 28}
                textAnchor="middle"
                fill={C.paper}
                fontFamily={FONT_EN}
                fontSize={22}
                fontWeight={800}
              >
                {state === 'cytosol-only'
                  ? 'Cytosol (Aqueous Matrix Only)'
                  : state === 'with-cytoskeleton'
                  ? 'Cytoplasm + Cytoskeleton Lattice'
                  : 'Eukaryotic Cytoplasm = Cytosol + Organelles'}
              </text>
            </g>
          )}
        </g>
      )}
    </svg>
  );
};
