import React, { useId, useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { desaturate, luminance, mix, rgba, shade, tint } from '../../../lib/color';
import { clamp } from '../../../lib/anim';
import { ngon, pointsToPath } from '../../../lib/geometry';
import { TRNA_MOLECULE_CONFIG, type TrnaMoleculeProps } from './trnaMoleculeConfig';
import { computeTrnaMoleculeGeometry } from './trnaMoleculeGeometry';

export const TrnaMolecule: React.FC<TrnaMoleculeProps> = ({
  width = TRNA_MOLECULE_CONFIG.DEFAULT_WIDTH,
  height = TRNA_MOLECULE_CONFIG.DEFAULT_HEIGHT,
  state = 'aminoacyl',
  progress = 0,
  anticodon = 'UAC',
  aminoAcidLabel = 'fMet',
  aminoAcidBadge = 'circle',
  aminoAcidColor,
  hidePeptideBeads = false,
  peptideCount = 3,
  color = C.teal,
  opacity = 1,
}) => {
  const uid = useId();
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeTrnaMoleculeGeometry({
        width,
        height,
        state,
        progress: safeP,
        anticodon,
        peptideCount,
      }),
    [width, height, state, safeP, anticodon, peptideCount]
  );

  const baseFill =
    state === 'deacylated'
      ? desaturate(tint(color, 0.2), 0.45)
      : hl > 0
      ? mix(color, C.yellow, hl * 0.45)
      : color;

  const gradId = `trna-body-${uid}`;
  const beadPalette = [C.yellow, C.blue, C.purple, C.teal];

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`tRNA Molecule (${state})`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={tint(baseFill, 0.16)} />
          <stop offset="100%" stopColor={shade(baseFill, 0.14)} />
        </linearGradient>
      </defs>

      {/* 底部反密码子配对齿 */}
      {geom.teethX.map((tx, idx) => (
        <g key={`tooth-${idx}`}>
          <line
            x1={tx}
            y1={geom.teethTopY}
            x2={tx}
            y2={geom.teethBotY}
            stroke={C.ink}
            strokeWidth={LW.slab + 4}
            strokeLinecap="round"
          />
          <line
            x1={tx}
            y1={geom.teethTopY}
            x2={tx}
            y2={geom.teethBotY}
            stroke={C.yellow}
            strokeWidth={LW.slab}
            strokeLinecap="round"
          />
        </g>
      ))}

      {/* 主体投影 */}
      <path
        d={geom.bodyPath}
        transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
        fill={rgba(C.ink, LIGHT.alpha)}
      />

      {/* 高亮外发光 */}
      {hl > 0 && (
        <path
          d={geom.bodyPath}
          fill="none"
          stroke={rgba(C.yellow, TRNA_MOLECULE_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
          strokeWidth={LW.chain * 2}
          strokeLinejoin="round"
        />
      )}

      {/* tRNA 主体轮廓 */}
      <path
        d={geom.bodyPath}
        fill={`url(#${gradId})`}
        stroke={C.ink}
        strokeWidth={hl > 0 ? LW.heavy : LW.bold}
        strokeLinejoin="round"
      />

      {/* 内部茎环结构中轴线 */}
      <path
        d={geom.innerStemPath}
        fill="none"
        stroke={rgba(C.paper, 0.55)}
        strokeWidth={LW.line}
        strokeDasharray="10 8"
        strokeLinecap="round"
      />

      {/* 3'-CCA 端基短标 */}
      <text
        x={geom.cx}
        y={geom.cargoAnchor.y + 38}
        textAnchor="middle"
        fill={C.white}
        fontFamily={FONT_MONO}
        fontSize={18}
        fontWeight={800}
      >
        3&apos;
      </text>

      {/* 反密码子槽位铭牌 */}
      <rect
        x={geom.anticodonBox.x}
        y={geom.anticodonBox.y}
        width={geom.anticodonBox.w}
        height={geom.anticodonBox.h}
        rx={8}
        fill={C.paper}
        stroke={C.ink}
        strokeWidth={LW.thin}
      />
      <text
        x={geom.cx}
        y={geom.anticodonBox.y + 26}
        textAnchor="middle"
        fill={C.ink}
        fontFamily={FONT_MONO}
        fontSize={24}
        fontWeight={800}
        letterSpacing={4}
      >
        {geom.anticodonBases.join('')}
      </text>

      {/* 顶部氨基酸 / 肽酰 / 空载态 */}
      {(state === 'aminoacyl' || state === 'highlighted') && (() => {
        const badgeFill = aminoAcidColor ?? C.yellow;
        const badgeTextFill = luminance(badgeFill) > 0.45 ? C.ink : C.white;
        const hexPath =
          aminoAcidBadge === 'hexagon'
            ? pointsToPath(
                ngon(
                  geom.aminoAcidPos.cx,
                  geom.aminoAcidPos.cy,
                  geom.aminoAcidPos.r * 1.12,
                  6,
                  Math.PI / 6
                ),
                true
              )
            : '';
        const diamondPath =
          aminoAcidBadge === 'diamond'
            ? pointsToPath(
                ngon(
                  geom.aminoAcidPos.cx,
                  geom.aminoAcidPos.cy,
                  geom.aminoAcidPos.r * 1.18,
                  4,
                  0
                ),
                true
              )
            : '';
        return (
          <g>
            <line
              x1={geom.cargoAnchor.x}
              y1={geom.cargoAnchor.y + 10}
              x2={geom.aminoAcidPos.cx}
              y2={geom.aminoAcidPos.cy + geom.aminoAcidPos.r}
              stroke={C.ink}
              strokeWidth={LW.bold}
            />
            {aminoAcidBadge === 'hexagon' ? (
              <>
                <path
                  d={hexPath}
                  transform={`translate(${LIGHT.dx * 0.6}, ${LIGHT.dy * 0.6})`}
                  fill={rgba(C.ink, LIGHT.alpha)}
                />
                <path
                  d={hexPath}
                  fill={badgeFill}
                  stroke={C.ink}
                  strokeWidth={LW.bold}
                  strokeLinejoin="round"
                />
              </>
            ) : aminoAcidBadge === 'diamond' ? (
              <>
                <path
                  d={diamondPath}
                  transform={`translate(${LIGHT.dx * 0.6}, ${LIGHT.dy * 0.6})`}
                  fill={rgba(C.ink, LIGHT.alpha)}
                />
                <path
                  d={diamondPath}
                  fill={badgeFill}
                  stroke={C.ink}
                  strokeWidth={LW.bold}
                  strokeLinejoin="round"
                />
              </>
            ) : (
              <>
                <circle
                  cx={geom.aminoAcidPos.cx + LIGHT.dx * 0.6}
                  cy={geom.aminoAcidPos.cy + LIGHT.dy * 0.6}
                  r={geom.aminoAcidPos.r}
                  fill={rgba(C.ink, LIGHT.alpha)}
                />
                <circle
                  cx={geom.aminoAcidPos.cx}
                  cy={geom.aminoAcidPos.cy}
                  r={geom.aminoAcidPos.r}
                  fill={badgeFill}
                  stroke={C.ink}
                  strokeWidth={LW.bold}
                />
              </>
            )}
            {aminoAcidLabel && (
              <text
                x={geom.aminoAcidPos.cx}
                y={geom.aminoAcidPos.cy + 7}
                textAnchor="middle"
                fill={badgeTextFill}
                fontFamily={FONT_EN}
                fontSize={20}
                fontWeight={800}
              >
                {aminoAcidLabel}
              </text>
            )}
          </g>
        );
      })()}

      {state === 'peptidyl' && !hidePeptideBeads && (
        <g>
          <path
            d={geom.peptideBondPath}
            fill="none"
            stroke={C.ink}
            strokeWidth={LW.bold}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {geom.peptideBeads.map((bead) => {
            const fill = beadPalette[bead.index % beadPalette.length];
            const isDark = fill === C.blue || fill === C.purple || fill === C.teal;
            return (
              <g key={`pbead-${bead.index}`}>
                <circle
                  cx={bead.cx}
                  cy={bead.cy}
                  r={bead.r}
                  fill={fill}
                  stroke={C.ink}
                  strokeWidth={LW.line}
                />
                {bead.index === geom.peptideBeads.length - 1 && (
                  <text
                    x={bead.cx}
                    y={bead.cy + 6}
                    textAnchor="middle"
                    fill={isDark ? C.white : C.ink}
                    fontFamily={FONT_MONO}
                    fontSize={16}
                    fontWeight={800}
                  >
                    N
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}

      {state === 'deacylated' && (
        <g>
          <circle
            cx={geom.aminoAcidPos.cx}
            cy={geom.aminoAcidPos.cy}
            r={geom.aminoAcidPos.r * 0.85}
            fill={rgba(C.paper, 0.4)}
            stroke={C.ink}
            strokeWidth={LW.line}
            strokeDasharray="8 6"
          />
          <text
            x={geom.aminoAcidPos.cx}
            y={geom.aminoAcidPos.cy + 6}
            textAnchor="middle"
            fill={C.ink}
            fontFamily={FONT_MONO}
            fontSize={18}
            fontWeight={700}
          >
            OH
          </text>
        </g>
      )}
    </svg>
  );
};
