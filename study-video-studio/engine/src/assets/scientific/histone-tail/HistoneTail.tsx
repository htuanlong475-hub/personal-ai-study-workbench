import React, { useMemo } from 'react';
import { C, LW } from '../../../theme';
import { mix, rgba } from '../../../lib/color';
import { clamp } from '../../../lib/anim';
import { HISTONE_TAIL_CONFIG, type HistoneTailProps } from './histoneTailConfig';
import { computeHistoneTailGeometry } from './histoneTailGeometry';

export const HistoneTail: React.FC<HistoneTailProps> = ({
  width = HISTONE_TAIL_CONFIG.DEFAULT_WIDTH,
  height = HISTONE_TAIL_CONFIG.DEFAULT_HEIGHT,
  state = 'idle',
  progress = 0,
  draw = 1,
  color = C.yellow,
  opacity = 1,
  siteCount = HISTONE_TAIL_CONFIG.DEFAULT_SITE_COUNT,
  bend = 0.3,
}) => {
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;
  const strokeColor = hl > 0 ? mix(color, C.teal, hl * 0.65) : color;
  const sw = HISTONE_TAIL_CONFIG.STROKE_WIDTH * (1 + (HISTONE_TAIL_CONFIG.HIGHLIGHT_STROKE_MULT - 1) * hl);
  const glow = rgba(C.yellow, HISTONE_TAIL_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl);

  const geom = useMemo(
    () => computeHistoneTailGeometry({ width, height, state, progress: safeP, draw: clamp(draw, 0, 1), siteCount, bend }),
    [width, height, state, safeP, draw, siteCount, bend]
  );

  return (
    <svg width={width} height={height} viewBox={geom.viewBox} opacity={clamp(opacity, 0, 1)} role="img" aria-label="Histone N-Terminal Tail">
      {hl > 0 && <path d={geom.tailPath} fill="none" stroke={glow} strokeWidth={sw * 1.9} strokeLinecap="round" />}
      <path d={geom.tailPath} fill="none" stroke={C.ink} strokeWidth={sw + 4} strokeLinecap="round" />
      <path d={geom.tailPath} fill="none" stroke={strokeColor} strokeWidth={sw} strokeLinecap="round" />
      <circle cx={geom.anchor.x} cy={geom.anchor.y} r={24} fill={C.ink} />
      {geom.sites.map((s) =>
        s.visible ? (
          <g key={s.id}>
            <line x1={s.x} y1={s.y} x2={s.x} y2={s.stemTopY} stroke={C.ink} strokeWidth={LW.line} strokeLinecap="round" />
            <circle cx={s.x} cy={s.stemTopY} r={HISTONE_TAIL_CONFIG.SITE_RADIUS} fill={C.white} stroke={C.ink} strokeWidth={LW.line} />
          </g>
        ) : null
      )}
    </svg>
  );
};
