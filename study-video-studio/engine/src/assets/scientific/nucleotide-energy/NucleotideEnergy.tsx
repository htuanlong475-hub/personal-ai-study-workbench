import React, { useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba, tint } from '../../../lib/color';
import { clamp } from '../../../lib/anim';
import {
  NUCLEOTIDE_ENERGY_CONFIG,
  type NucleotideEnergyProps,
} from './nucleotideEnergyConfig';
import { computeNucleotideEnergyGeometry } from './nucleotideEnergyGeometry';

export const NucleotideEnergy: React.FC<NucleotideEnergyProps> = ({
  width = NUCLEOTIDE_ENERGY_CONFIG.DEFAULT_WIDTH,
  height = NUCLEOTIDE_ENERGY_CONFIG.DEFAULT_HEIGHT,
  kind = 'GTP',
  state = 'triphosphate',
  progress = 0,
  opacity = 1,
}) => {
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeNucleotideEnergyGeometry({
        width,
        height,
        kind,
        state,
        progress: safeP,
      }),
    [width, height, kind, state, safeP]
  );

  const rawBaseFill = kind === 'GTP' ? C.teal : C.purple;
  const baseFill = hl > 0 ? mix(rawBaseFill, C.yellow, hl * 0.45) : rawBaseFill;
  const sugarFill = hl > 0 ? mix(C.blue, C.yellow, hl * 0.45) : tint(C.blue, 0.22);
  const strokeW = hl > 0 ? LW.heavy : LW.bold;

  const showBetaGammaBond = state === 'triphosphate' || state === 'highlighted' || (state === 'hydrolyzing' && safeP < 0.35);

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Nucleotide Energy Molecule ${kind} (${state})`}
    >
      {/* 连接键 */}
      <path d={geom.baseToSugarPath} fill="none" stroke={C.ink} strokeWidth={LW.bold} strokeLinecap="round" />
      <path d={geom.sugarToAlphaPath} fill="none" stroke={C.ink} strokeWidth={LW.bold} strokeLinecap="round" />
      <path d={geom.alphaToBetaPath} fill="none" stroke={C.ink} strokeWidth={LW.bold} strokeLinecap="round" strokeLinejoin="round" />
      {showBetaGammaBond && (
        <path
          d={geom.betaToGammaPath}
          fill="none"
          stroke={state === 'hydrolyzing' ? C.red : C.ink}
          strokeWidth={LW.bold}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* 水解能量释放星芒 */}
      {geom.burstAlpha > 0 && (
        <g opacity={geom.burstAlpha}>
          {geom.burstRays.map((ray, idx) => (
            <line
              key={`ray-${idx}`}
              x1={ray.x1}
              y1={ray.y1}
              x2={ray.x2}
              y2={ray.y2}
              stroke={idx % 2 === 0 ? C.red : C.yellow}
              strokeWidth={LW.bold}
              strokeLinecap="round"
            />
          ))}
        </g>
      )}

      {/* 碱基六边形 */}
      <g>
        <path
          d={geom.basePath}
          transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
          fill={rgba(C.ink, LIGHT.alpha)}
        />
        {hl > 0 && (
          <path
            d={geom.basePath}
            fill="none"
            stroke={rgba(C.yellow, NUCLEOTIDE_ENERGY_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
            strokeWidth={LW.chain * 1.8}
            strokeLinejoin="round"
          />
        )}
        <path
          d={geom.basePath}
          fill={baseFill}
          stroke={C.ink}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
        <text
          x={geom.baseCenter.x}
          y={geom.baseCenter.y + 14}
          textAnchor="middle"
          fill={C.white}
          fontFamily={FONT_EN}
          fontSize={44}
          fontWeight={800}
        >
          {geom.baseLetter}
        </text>
      </g>

      {/* 五碳核糖 */}
      <g>
        <path
          d={geom.sugarPath}
          transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
          fill={rgba(C.ink, LIGHT.alpha)}
        />
        <path
          d={geom.sugarPath}
          fill={sugarFill}
          stroke={C.ink}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
        <text
          x={geom.sugarCenter.x}
          y={geom.sugarCenter.y + 9}
          textAnchor="middle"
          fill={C.white}
          fontFamily={FONT_MONO}
          fontSize={24}
          fontWeight={800}
        >
          Rib
        </text>
      </g>

      {/* 磷酸基团 α / β / γ(Pi) */}
      {geom.phosphates.map((node) => {
        const nodeFill = node.detached ? tint(C.yellow, 0.35) : C.yellow;
        return (
          <g key={node.id}>
            <circle
              cx={node.cx + LIGHT.dx * 0.7}
              cy={node.cy + LIGHT.dy * 0.7}
              r={node.r}
              fill={rgba(C.ink, LIGHT.alpha)}
            />
            {hl > 0 && (
              <circle
                cx={node.cx}
                cy={node.cy}
                r={node.r + 10}
                fill="none"
                stroke={rgba(C.yellow, NUCLEOTIDE_ENERGY_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
                strokeWidth={LW.heavy}
              />
            )}
            <circle
              cx={node.cx}
              cy={node.cy}
              r={node.r}
              fill={nodeFill}
              stroke={node.detached ? C.red : C.ink}
              strokeWidth={strokeW}
              strokeDasharray={node.detached && state === 'hydrolyzing' ? '10 6' : undefined}
            />
            <text
              x={node.cx}
              y={node.cy + 9}
              textAnchor="middle"
              fill={C.ink}
              fontFamily={FONT_MONO}
              fontSize={24}
              fontWeight={800}
            >
              {node.symbol}
            </text>
          </g>
        );
      })}

      {/* 分子状态徽章（GTP/ATP 或 GDP/ADP + Pi） */}
      <g>
        <rect
          x={geom.badgeCenter.x - 54}
          y={geom.badgeCenter.y - 24}
          width={108}
          height={48}
          rx={10}
          fill={C.ink}
        />
        <text
          x={geom.badgeCenter.x}
          y={geom.badgeCenter.y + 10}
          textAnchor="middle"
          fill={C.paper}
          fontFamily={FONT_MONO}
          fontSize={28}
          fontWeight={800}
        >
          {geom.badgeText}
        </text>
      </g>

      {geom.piLabelPos && (
        <g>
          <rect
            x={geom.piLabelPos.x - 42}
            y={geom.piLabelPos.y - 24}
            width={84}
            height={48}
            rx={10}
            fill={C.red}
          />
          <text
            x={geom.piLabelPos.x}
            y={geom.piLabelPos.y + 10}
            textAnchor="middle"
            fill={C.white}
            fontFamily={FONT_MONO}
            fontSize={26}
            fontWeight={800}
          >
            + Pi
          </text>
        </g>
      )}
    </svg>
  );
};
