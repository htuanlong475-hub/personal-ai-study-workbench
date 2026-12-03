import React from 'react';
import { interpolatePaths } from '@remotion/paths';
import { clamp } from '../../lib/anim';
import { useStageTheme } from '../../stage/ThemeTokenContext';

export interface MorphPathProps {
  from: string;
  to: string;
  u: number;
  stroke?: string;
  fill?: string;
  strokeWidth?: number;
}

/**
 * Deterministic SVG shape/path morphing via `@remotion/paths` `interpolatePaths`.
 */
export const MorphPath: React.FC<MorphPathProps> = ({
  from,
  to,
  u,
  stroke,
  fill = 'none',
  strokeWidth = 3,
}) => {
  const theme = useStageTheme();
  const t = clamp(u);
  const d = interpolatePaths(t, [0, 1], [from, to], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <path
      d={d}
      fill={fill}
      stroke={stroke ?? theme.accent}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
};
