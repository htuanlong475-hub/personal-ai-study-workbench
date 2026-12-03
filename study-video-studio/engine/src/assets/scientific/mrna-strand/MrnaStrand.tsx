import React, { useMemo } from 'react';
import { C, FONT_MONO, LIGHT, LW } from '../../../theme';
import { luminance, mix, rgba, tint } from '../../../lib/color';
import { clamp } from '../../../lib/anim';
import { MRNA_STRAND_CONFIG, type MrnaStrandProps } from './mrnaStrandConfig';
import { computeMrnaStrandGeometry } from './mrnaStrandGeometry';

export const MrnaStrand: React.FC<MrnaStrandProps> = ({
  width = MRNA_STRAND_CONFIG.DEFAULT_WIDTH,
  height = MRNA_STRAND_CONFIG.DEFAULT_HEIGHT,
  state = 'idle',
  progress = 0,
  codons,
  highlightedIndex = 1,
  showDirection = true,
  color,
  opacity = 1,
  sdColor,
  startColor,
  highlightedSlots,
  showCodonGrid = true,
}) => {
  const safeP = clamp(progress, 0, 1);
  const globalHl = state === 'highlighted' ? safeP : 0;
  const slotHlStrength =
    highlightedSlots && highlightedSlots.length > 0
      ? Math.max(0.45, safeP)
      : state === 'idle'
      ? 0
      : Math.max(0.35, safeP);
  const mainColor = color ?? C.blue;
  const resolvedSdColor = sdColor ?? C.purple;
  const resolvedStartColor = startColor ?? C.teal;

  const resolvedCodons = useMemo(
    () => (codons && codons.length > 0 ? codons : [...MRNA_STRAND_CONFIG.DEFAULT_CODONS]),
    [codons]
  );

  const geom = useMemo(
    () =>
      computeMrnaStrandGeometry({
        width,
        height,
        state,
        progress: safeP,
        codons: resolvedCodons,
        highlightedIndex,
        highlightedSlots,
      }),
    [width, height, state, safeP, resolvedCodons, highlightedIndex, highlightedSlots]
  );

  const backboneColor = globalHl > 0 ? mix(mainColor, C.yellow, globalHl * 0.55) : mainColor;

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label="Single-Stranded mRNA with Codon Grid"
    >
      {/* 全局高亮光晕 */}
      {globalHl > 0 && (
        <path
          d={geom.backbonePath}
          fill="none"
          stroke={rgba(C.yellow, MRNA_STRAND_CONFIG.HIGHLIGHT_GLOW_OPACITY * globalHl)}
          strokeWidth={LW.chain * 2.2}
          strokeLinecap="round"
        />
      )}

      {/* 骨架投影 */}
      <path
        d={geom.backbonePath}
        transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
        fill="none"
        stroke={rgba(C.ink, LIGHT.alpha)}
        strokeWidth={LW.chain}
        strokeLinecap="round"
      />

      {/* 密码子碱基齿（3 nt 格栅） */}
      {showCodonGrid && geom.slots.map((slot) => {
        const toothColor =
          slot.kind === 'sd'
            ? resolvedSdColor
            : slot.kind === 'start'
            ? resolvedStartColor
            : slot.kind === 'stop'
            ? C.red
            : mainColor;
        const customKindOverride =
          (slot.kind === 'sd' && sdColor !== undefined) ||
          (slot.kind === 'start' && startColor !== undefined);
        const activeToothColor =
          slot.isHighlighted && !customKindOverride
            ? mix(toothColor, C.yellow, slotHlStrength * 0.5)
            : toothColor;

        return (
          <g key={`teeth-${slot.index}`}>
            {slot.teethX.map((tx, ti) => (
              <g key={ti}>
                <line
                  x1={tx}
                  y1={slot.teethBotY}
                  x2={tx}
                  y2={slot.teethTopY}
                  stroke={C.ink}
                  strokeWidth={LW.slab + 4}
                  strokeLinecap="round"
                />
                <line
                  x1={tx}
                  y1={slot.teethBotY}
                  x2={tx}
                  y2={slot.teethTopY}
                  stroke={activeToothColor}
                  strokeWidth={LW.slab}
                  strokeLinecap="round"
                />
              </g>
            ))}
          </g>
        );
      })}

      {/* 单链 mRNA 磷酸-核糖主链 */}
      <path
        d={geom.backbonePath}
        fill="none"
        stroke={C.ink}
        strokeWidth={LW.chain + 6}
        strokeLinecap="round"
      />
      <path
        d={geom.backbonePath}
        fill="none"
        stroke={backboneColor}
        strokeWidth={LW.chain}
        strokeLinecap="round"
      />

      {/* 5' → 3' 方向箭头 */}
      {showDirection && (
        <g>
          <path d={geom.arrowPath} fill={backboneColor} stroke={C.ink} strokeWidth={LW.line} strokeLinejoin="round" />
          <rect
            x={geom.fivePrimePos.x - 32}
            y={geom.fivePrimePos.y - 24}
            width={64}
            height={48}
            rx={10}
            fill={C.ink}
          />
          <text
            x={geom.fivePrimePos.x}
            y={geom.fivePrimePos.y + 10}
            textAnchor="middle"
            fill={C.paper}
            fontFamily={FONT_MONO}
            fontSize={28}
            fontWeight={800}
          >
            5&apos;
          </text>
          <rect
            x={geom.threePrimePos.x - 32}
            y={geom.threePrimePos.y - 24}
            width={64}
            height={48}
            rx={10}
            fill={C.ink}
          />
          <text
            x={geom.threePrimePos.x}
            y={geom.threePrimePos.y + 10}
            textAnchor="middle"
            fill={C.paper}
            fontFamily={FONT_MONO}
            fontSize={28}
            fontWeight={800}
          >
            3&apos;
          </text>
        </g>
      )}

      {/* 密码子格栅卡片 */}
      {showCodonGrid && geom.slots.map((slot) => {
        const baseFill =
          slot.kind === 'sd'
            ? resolvedSdColor
            : slot.kind === 'start'
            ? resolvedStartColor
            : slot.kind === 'stop'
            ? C.red
            : tint(C.paper, 0.65);

        const customKindOverride =
          (slot.kind === 'sd' && sdColor !== undefined) ||
          (slot.kind === 'start' && startColor !== undefined);
        const cardFill =
          slot.isHighlighted && !customKindOverride
            ? mix(baseFill, C.yellow, slotHlStrength * 0.72)
            : baseFill;

        const haloColor = customKindOverride ? baseFill : C.yellow;
        const textFill = luminance(cardFill) > 0.45 ? C.ink : C.white;

        return (
          <g key={`card-${slot.index}`}>
            {slot.isHighlighted && (
              <rect
                x={slot.x - 8}
                y={slot.y - 8}
                width={slot.w + 16}
                height={slot.h + 16}
                rx={16}
                fill="none"
                stroke={rgba(haloColor, 0.78 * slotHlStrength)}
                strokeWidth={LW.heavy}
              />
            )}
            <rect
              x={slot.x}
              y={slot.y}
              width={slot.w}
              height={slot.h}
              rx={12}
              fill={cardFill}
              stroke={C.ink}
              strokeWidth={slot.isHighlighted ? LW.bold : LW.line}
            />
            <text
              x={slot.cx}
              y={slot.y + slot.h * 0.65}
              textAnchor="middle"
              fill={textFill}
              fontFamily={FONT_MONO}
              fontSize={Math.round(slot.h * 0.48)}
              fontWeight={800}
            >
              {slot.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
