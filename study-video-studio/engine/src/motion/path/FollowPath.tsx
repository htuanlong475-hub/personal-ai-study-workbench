import React, { useId } from 'react';
import { C, LW } from '../../theme';
import { alpha } from '../../lib/color';
import { clamp } from '../../lib/anim';
import { applyEasing } from '../curves';
import { samplePathAt, slicePathPolyline } from './bezier';
import type { MotionBaseProps } from '../types';

export interface FollowPathProps extends MotionBaseProps {
  /** Cubic/quadratic/polyline SVG path `d` string. */
  pathD: string;
  /** Rotate children to match path tangent angle. */
  autoRotate?: boolean;
  /** Additional angle offset in degrees when `autoRotate` is enabled. */
  rotateOffset?: number;
  /** Render a fading kinetic motion trail behind the moving object. */
  trail?: boolean;
  /** Trail stroke color token (defaults to `C.teal`). */
  trailColor?: string;
  /** Normalized trail arc length in [0.04, 0.5]. */
  trailLength?: number;
  /** Trail stroke width. */
  trailWidth?: number;
  /** Optional subtle dashed guide curve underneath. */
  showGuide?: boolean;
  children?: React.ReactNode;
}

/**
 * MOT-FOLLOW-PATH: Cruises arbitrary children along a Bezier SVG path with
 * deterministic tangent rotation and a fading gradient motion trail.
 */
export const FollowPath: React.FC<FollowPathProps> = ({
  progress,
  easing = 'whip',
  pathD,
  autoRotate = false,
  rotateOffset = 0,
  trail = true,
  trailColor = C.teal,
  trailLength = 0.22,
  trailWidth = LW.mid,
  showGuide = false,
  className,
  style,
  children,
}) => {
  const rawId = useId();
  const gradId = `mot-follow-trail-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const p = clamp(progress);
  const u = clamp(applyEasing(p, easing), 0, 1);
  const head = samplePathAt(pathD, u, 28);
  const tailU = Math.max(0, u - clamp(trailLength, 0.04, 0.5));
  const tail = samplePathAt(pathD, tailU, 28);
  const trailD = trail && u > 0.005 ? slicePathPolyline(pathD, tailU, u, 16) : '';
  const trailOpacity = clamp(Math.sin(Math.PI * clamp(p, 0, 1)) * 1.4, 0, 1);

  const transform = autoRotate
    ? `translate(${head.x.toFixed(2)}, ${head.y.toFixed(2)}) rotate(${(head.angleDeg + rotateOffset).toFixed(2)})`
    : `translate(${head.x.toFixed(2)}, ${head.y.toFixed(2)})`;

  return (
    <g className={className} style={style}>
      {trail && trailD ? (
        <defs>
          <linearGradient
            id={gradId}
            gradientUnits="userSpaceOnUse"
            x1={tail.x.toFixed(2)}
            y1={tail.y.toFixed(2)}
            x2={head.x.toFixed(2)}
            y2={head.y.toFixed(2)}
          >
            <stop offset="0%" stopColor={trailColor} stopOpacity={0} />
            <stop offset="100%" stopColor={trailColor} stopOpacity={0.82} />
          </linearGradient>
        </defs>
      ) : null}

      {showGuide ? (
        <path
          d={pathD}
          fill="none"
          stroke={alpha(C.ink, 0.18)}
          strokeWidth={LW.hairline}
          strokeDasharray="5 6"
          strokeLinecap="round"
        />
      ) : null}

      {trail && trailD ? (
        <path
          d={trailD}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={trailWidth}
          strokeLinecap="round"
          opacity={trailOpacity}
        />
      ) : null}

      <g transform={transform}>{children}</g>
    </g>
  );
};
