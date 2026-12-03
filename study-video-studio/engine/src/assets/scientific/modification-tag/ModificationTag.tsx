import React, { useMemo } from 'react';
import { C, LW } from '../../../theme';
import { mix, rgba } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import { MOD_TAG_CONFIG, type ModificationTagProps } from './modificationTagConfig';
import { computeModificationTagGeometry } from './modificationTagGeometry';

export const ModificationTag: React.FC<ModificationTagProps> = ({
  width = MOD_TAG_CONFIG.DEFAULT_WIDTH,
  height = MOD_TAG_CONFIG.DEFAULT_HEIGHT,
  state = 'idle',
  progress = 0,
  spin = 0,
  opacity = 1,
  kind = 'Ac',
  polarity = 'neutral',
}) => {
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;
  const geom = useMemo(() => computeModificationTagGeometry({ width, height }), [width, height]);

  const baseFill =
    polarity === 'active'
      ? C.teal
      : polarity === 'repress'
      ? C.red
      : kind === 'Ac'
      ? C.teal
      : kind === 'Me'
      ? C.purple
      : kind === 'P'
      ? C.yellow
      : C.red;

  const fill = hl > 0 ? mix(baseFill, C.yellow, hl * 0.5) : baseFill;
  const sw = hl > 0 ? LW.slab : LW.bold;
  const rot = spin * 360;

  return (
    <svg width={width} height={height} viewBox={geom.viewBox} opacity={clamp(opacity, 0, 1)} role="img" aria-label="Chemical Modification Tag">
      <g transform={`rotate(${px(rot)}, ${px(geom.cx)}, ${px(geom.cy)})`}>
        <path d={geom.stemPath} fill="none" stroke={C.ink} strokeWidth={LW.heavy} strokeLinecap="round" />
        <circle cx={geom.cx} cy={geom.cy + geom.r + MOD_TAG_CONFIG.STEM_LENGTH} r={12} fill={C.ink} />
        {hl > 0 && <circle cx={geom.cx} cy={geom.cy} r={geom.r + 30} fill={rgba(C.yellow, MOD_TAG_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)} />}
        {kind === 'Ac' && (
          <rect x={geom.cx - geom.r} y={geom.cy - geom.r * 0.72} width={geom.r * 2} height={geom.r * 1.44} rx={22} fill={fill} stroke={C.ink} strokeWidth={sw} />
        )}
        {kind === 'Me' && <path d={geom.diamondPath} fill={fill} stroke={C.ink} strokeWidth={sw} strokeLinejoin="round" />}
        {kind === 'P' && <circle cx={geom.cx} cy={geom.cy} r={geom.r} fill={fill} stroke={C.ink} strokeWidth={sw} />}
        {kind === 'Ub' && <path d={geom.hexPath} fill={fill} stroke={C.ink} strokeWidth={sw} strokeLinejoin="round" />}
      </g>
    </svg>
  );
};
