import React, { useMemo } from 'react';
import { C, LW } from '../../../theme';
import { mix, shade, tint, rgba, depthTone } from '../../../lib/color';
import { clamp } from '../../../lib/anim';
import {
  DNA_CONFIG,
  type DnaDoubleHelixProps,
} from './dnaDoubleHelixConfig';
import {
  computeDnaDoubleHelixGeometry,
  type HelixSegment,
  type TerminusMarker,
} from './dnaDoubleHelixGeometry';

export const DnaDoubleHelix: React.FC<DnaDoubleHelixProps> = ({
  width = DNA_CONFIG.DEFAULT_WIDTH,
  height = DNA_CONFIG.DEFAULT_HEIGHT,
  state = 'idle',
  progress = 0,
  draw = 1,
  spin = 0,
  color = C.blue,
  opacity = 1,
  turns = DNA_CONFIG.DEFAULT_TURNS,
  pairsPerTurn = DNA_CONFIG.DEFAULT_PAIRS_PER_TURN,
  showTermini = true,
  highlightTarget = 'all',
}) => {
  const safeProgress = clamp(progress, 0, 1);
  const safeDraw = clamp(draw, 0, 1);
  const safeOpacity = clamp(opacity, 0, 1);

  const highlightAmount = state === 'highlighted' ? safeProgress : 0;
  const isBackboneHighlighted =
    highlightAmount > 0 &&
    (highlightTarget === 'all' || highlightTarget === 'backbone');
  const isRungHighlighted =
    highlightAmount > 0 &&
    (highlightTarget === 'all' || highlightTarget === 'basePairs');

  const strandAColor = isBackboneHighlighted
    ? mix(color, C.yellow, highlightAmount)
    : color;
  const strandBColor = isBackboneHighlighted
    ? mix(shade(color, 0.22), tint(C.yellow, 0.14), highlightAmount)
    : mix(color, C.teal, 0.28);

  const strokeWidth =
    DNA_CONFIG.BASE_STROKE_WIDTH *
    (1 +
      (DNA_CONFIG.HIGHLIGHT_STROKE_MULTIPLIER - 1) *
        (isBackboneHighlighted ? highlightAmount : 0));
  const glowWidth =
    DNA_CONFIG.BASE_STROKE_WIDTH * DNA_CONFIG.HIGHLIGHT_GLOW_MULTIPLIER;
  const glowStroke = rgba(
    C.yellow,
    DNA_CONFIG.HIGHLIGHT_GLOW_OPACITY * highlightAmount
  );
  const terminusRadius =
    DNA_CONFIG.BASE_STROKE_WIDTH * DNA_CONFIG.TERMINUS_RADIUS_MULTIPLIER;

  const geometry = useMemo(
    () =>
      computeDnaDoubleHelixGeometry({
        width,
        height,
        state,
        progress: safeProgress,
        draw: safeDraw,
        spin,
        turns,
        pairsPerTurn,
      }),
    [width, height, state, safeProgress, safeDraw, spin, turns, pairsPerTurn]
  );

  const renderTerminus = (marker: TerminusMarker) => {
    const fill = marker.end === '5p' ? C.yellow : C.purple;
    return (
      <g key={marker.id}>
        <circle
          cx={marker.x}
          cy={marker.y}
          r={terminusRadius}
          fill={fill}
          stroke={C.ink}
          strokeWidth={LW.thin}
        />
      </g>
    );
  };

  const renderSegment = (seg: HelixSegment) => {
    const baseColor = seg.strand === 'A' ? strandAColor : strandBColor;
    const tonedColor = depthTone(baseColor, seg.avgDepth);
    return (
      <g key={seg.id}>
        {isBackboneHighlighted && (
          <path
            d={seg.d}
            fill="none"
            stroke={glowStroke}
            strokeWidth={glowWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        <path
          d={seg.d}
          fill="none"
          stroke={C.ink}
          strokeWidth={strokeWidth + DNA_CONFIG.OUTLINE_PADDING}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={seg.d}
          fill="none"
          stroke={tonedColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  };

  return (
    <svg
      width={width}
      height={height}
      viewBox={geometry.viewBox}
      opacity={safeOpacity}
      role="img"
      aria-label="DNA Double Helix"
    >
      {/* Layer 1: 背面层（z < 0 骨架段与背向端点） */}
      <g data-layer="back">
        {geometry.backSegments.map(renderSegment)}
        {showTermini && geometry.backTermini.map(renderTerminus)}
      </g>

      {/* Layer 2: 主体层（互补碱基对横档与氢键中缝） */}
      <g data-layer="body">
        {geometry.rungs.map((rung) => {
          const leftBase = rung.pairType === 'AT' ? C.teal : C.yellow;
          const rightBase = rung.pairType === 'AT' ? C.red : C.purple;
          const rungWidth =
            DNA_CONFIG.RUNG_STROKE_WIDTH *
            (1 +
              (DNA_CONFIG.HIGHLIGHT_STROKE_MULTIPLIER - 1) *
                (isRungHighlighted ? highlightAmount : 0));

          return (
            <g key={rung.id}>
              {isRungHighlighted && (
                <>
                  <path
                    d={rung.leftPath}
                    fill="none"
                    stroke={glowStroke}
                    strokeWidth={rungWidth * 2}
                    strokeLinecap="round"
                  />
                  <path
                    d={rung.rightPath}
                    fill="none"
                    stroke={glowStroke}
                    strokeWidth={rungWidth * 2}
                    strokeLinecap="round"
                  />
                </>
              )}
              <path
                d={rung.leftPath}
                fill="none"
                stroke={depthTone(leftBase, rung.avgDepth)}
                strokeWidth={rungWidth}
                strokeLinecap="round"
              />
              <path
                d={rung.rightPath}
                fill="none"
                stroke={depthTone(rightBase, rung.avgDepth)}
                strokeWidth={rungWidth}
                strokeLinecap="round"
              />
              {!rung.split && rung.bondMidpoint && (
                <circle
                  cx={rung.bondMidpoint.x}
                  cy={rung.bondMidpoint.y}
                  r={rungWidth * 0.45}
                  fill={C.paper}
                  stroke={C.ink}
                  strokeWidth={LW.hair}
                />
              )}
            </g>
          );
        })}
      </g>

      {/* Layer 3: 正面层（z >= 0 骨架段、解旋叉节点与前景端点） */}
      <g data-layer="front">
        {geometry.frontSegments.map(renderSegment)}
        {geometry.forkMarker.visible && (
          <circle
            cx={geometry.forkMarker.x}
            cy={geometry.forkMarker.y}
            r={geometry.forkMarker.radius}
            fill={C.teal}
            stroke={C.ink}
            strokeWidth={LW.thin}
          />
        )}
        {showTermini && geometry.frontTermini.map(renderTerminus)}
      </g>
    </svg>
  );
};
