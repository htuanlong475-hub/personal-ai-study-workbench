import React, { useMemo } from 'react';
import { C, LW } from '../../../theme';
import { mix, rgba } from '../../../lib/color';
import { clamp } from '../../../lib/anim';
import { DNA_SEGMENT_CONFIG, type DnaSegmentProps } from './dnaSegmentConfig';
import { computeDnaSegmentGeometry } from './dnaSegmentGeometry';

export const DnaSegment: React.FC<DnaSegmentProps> = ({
  width = DNA_SEGMENT_CONFIG.DEFAULT_WIDTH,
  height = DNA_SEGMENT_CONFIG.DEFAULT_HEIGHT,
  state = 'idle',
  progress = 0,
  draw = 1,
  color = C.blue,
  opacity = 1,
  siteKind = 'none',
}) => {
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;
  const lineCol = hl > 0 ? mix(color, C.yellow, hl * 0.65) : color;
  const sw = DNA_SEGMENT_CONFIG.STROKE_WIDTH * (1 + 0.55 * hl);

  const geom = useMemo(
    () => computeDnaSegmentGeometry({ width, height, state, progress: safeP, draw: clamp(draw, 0, 1), siteKind }),
    [width, height, state, safeP, draw, siteKind]
  );

  const siteFill =
    siteKind === 'UAS' || siteKind === 'ARS'
      ? C.teal
      : siteKind === 'URS1'
      ? C.red
      : C.yellow;

  return (
    <svg width={width} height={height} viewBox={geom.viewBox} opacity={clamp(opacity, 0, 1)} role="img" aria-label="Linear DNA Segment">
      {hl > 0 && (
        <>
          <path d={geom.topPath} fill="none" stroke={rgba(C.yellow, DNA_SEGMENT_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)} strokeWidth={sw * 2} strokeLinecap="round" />
          <path d={geom.botPath} fill="none" stroke={rgba(C.yellow, DNA_SEGMENT_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)} strokeWidth={sw * 2} strokeLinecap="round" />
        </>
      )}
      <path d={geom.topPath} fill="none" stroke={C.ink} strokeWidth={sw + 4} strokeLinecap="round" />
      <path d={geom.botPath} fill="none" stroke={C.ink} strokeWidth={sw + 4} strokeLinecap="round" />
      <path d={geom.topPath} fill="none" stroke={lineCol} strokeWidth={sw} strokeLinecap="round" />
      <path d={geom.botPath} fill="none" stroke={lineCol} strokeWidth={sw} strokeLinecap="round" />
      {geom.siteBox && (
        <rect x={geom.siteBox.x} y={geom.siteBox.y} width={geom.siteBox.w} height={geom.siteBox.h} rx={10} fill={siteFill} stroke={C.ink} strokeWidth={LW.line} />
      )}
    </svg>
  );
};
