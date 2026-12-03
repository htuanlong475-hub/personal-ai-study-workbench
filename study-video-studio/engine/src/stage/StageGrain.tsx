import React, { useId } from 'react';
import { clamp } from '../lib/anim';
import { useStageTheme } from './ThemeTokenContext';

export interface StageGrainProps {
  /** Subtle tactile opacity (recommended 0.035–0.06). */
  opacity?: number;
  baseFrequency?: number;
  numOctaves?: number;
  seed?: number;
  blendMode?: React.CSSProperties['mixBlendMode'];
  style?: React.CSSProperties;
}

/**
 * Deterministic SVG fractalNoise paper/film grain overlay.
 * Adds tactile print/editorial warmth without altering frame timing.
 */
export const StageGrain: React.FC<StageGrainProps> = ({
  opacity = 0.045,
  baseFrequency = 0.78,
  numOctaves = 3,
  seed = 7,
  blendMode,
  style,
}) => {
  const uid = useId().replace(/:/g, '');
  const filterId = `stage-grain-${uid}`;
  const theme = useStageTheme();
  const resolvedOpacity = clamp(opacity, 0.035, 0.06);
  const resolvedBlend = blendMode ?? (theme.mode === 'dark' ? 'screen' : 'multiply');

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: resolvedOpacity,
        mixBlendMode: resolvedBlend,
        zIndex: 40,
        ...style,
      }}
    >
      <svg width="100%" height="100%" preserveAspectRatio="none" style={{ display: 'block' }}>
        <filter id={filterId}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency={baseFrequency}
            numOctaves={numOctaves}
            seed={seed}
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${filterId})`} />
      </svg>
    </div>
  );
};
