import React, { useMemo } from 'react';
import { C, LW } from '../../../theme';
import { mix, rgba } from '../../../lib/color';
import { clamp } from '../../../lib/anim';
import { NUCLEOSOME_CONFIG, type NucleosomeProps } from './nucleosomeConfig';
import { computeNucleosomeGeometry } from './nucleosomeGeometry';

export const NucleosomeAtom: React.FC<NucleosomeProps> = ({
  width = NUCLEOSOME_CONFIG.DEFAULT_WIDTH,
  height = NUCLEOSOME_CONFIG.DEFAULT_HEIGHT,
  state = 'idle',
  progress = 0,
  spin = 0,
  color = C.yellow,
  opacity = 1,
  chargeState = 'positive',
  showTail = true,
}) => {
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;
  const coreFill = hl > 0 ? mix(color, C.teal, hl * 0.55) : color;
  const sw = NUCLEOSOME_CONFIG.DNA_STROKE * (1 + (NUCLEOSOME_CONFIG.HIGHLIGHT_STROKE_MULT - 1) * hl);
  const glow = rgba(C.yellow, NUCLEOSOME_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl);

  const geom = useMemo(
    () => computeNucleosomeGeometry({ width, height, state, progress: safeP, spin }),
    [width, height, state, safeP, spin]
  );

  return (
    <svg width={width} height={height} viewBox={geom.viewBox} opacity={clamp(opacity, 0, 1)} role="img" aria-label="NucleosomeAtom">
      {/* Layer 1: Back */}
      <g data-layer="back">
        <path d={geom.backArc} fill="none" stroke={C.ink} strokeWidth={sw + 4} strokeLinecap="round" />
        <path d={geom.backArc} fill="none" stroke={C.blue} strokeWidth={sw} strokeLinecap="round" />
        {showTail && (
          <>
            <path d={geom.tailPath} fill="none" stroke={C.ink} strokeWidth={LW.slab + 2} strokeLinecap="round" />
            <path d={geom.tailPath} fill="none" stroke={coreFill} strokeWidth={LW.heavy} strokeLinecap="round" />
          </>
        )}
      </g>

      {/* Layer 2: Body (Histone Octamer Core) */}
      <g data-layer="body">
        {hl > 0 && <circle cx={geom.cx} cy={geom.cy} r={geom.r + 18} fill={glow} />}
        <circle cx={geom.cx} cy={geom.cy} r={geom.r} fill={coreFill} stroke={C.ink} strokeWidth={LW.bold} />
        {chargeState === 'positive' &&
          geom.chargeNodes.map((pt, idx) => (
            <g key={`chg-${idx}`}>
              <circle cx={pt.x} cy={pt.y} r={14} fill={C.white} stroke={C.red} strokeWidth={LW.thin} />
              <line x1={pt.x - 6} y1={pt.y} x2={pt.x + 6} y2={pt.y} stroke={C.red} strokeWidth={LW.thin} />
              <line x1={pt.x} y1={pt.y - 6} x2={pt.x} y2={pt.y + 6} stroke={C.red} strokeWidth={LW.thin} />
            </g>
          ))}
      </g>

      {/* Layer 3: Front (Wrapped DNA) */}
      <g data-layer="front">
        {[geom.leftArm, geom.rightArm, geom.frontWrapTop, geom.frontWrapBot].map((d, i) => (
          <g key={`dna-${i}`}>
            <path d={d} fill="none" stroke={C.ink} strokeWidth={sw + 4} strokeLinecap="round" />
            <path d={d} fill="none" stroke={C.blue} strokeWidth={sw} strokeLinecap="round" />
          </g>
        ))}
      </g>
    </svg>
  );
};
