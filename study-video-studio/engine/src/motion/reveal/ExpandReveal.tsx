import React, { useId } from 'react';
import { clamp } from '../../lib/anim';
import { applyEasing } from '../curves';
import type { MotionBaseProps, Point2D } from '../types';

export interface ExpandRevealProps extends MotionBaseProps {
  cx?: number;
  cy?: number;
  /** Legacy/ergonomic origin `[cx, cy]` overriding `cx` and `cy`. */
  origin?: Point2D;
  /** Legacy bounding box `[x, y, width, height]`; implies `'rect'` shape unless `shape` is explicitly provided. */
  bounds?: readonly [number, number, number, number];
  /** Optional single-axis expansion mode when using rectangular reveal. */
  axis?: 'x' | 'y';
  maxRadius?: number;
  shape?: 'circle' | 'rect';
  width?: number;
  height?: number;
  children?: React.ReactNode;
}

/**
 * MOT-EXPAND-REVEAL: Radial or symmetric box iris reveal using React.useId().
 */
export const ExpandReveal: React.FC<ExpandRevealProps> = ({
  progress,
  easing = 'snapOut',
  cx = 960,
  cy = 540,
  origin,
  bounds,
  axis,
  maxRadius = 400,
  shape,
  width = 600,
  height = 400,
  className,
  style,
  children,
}) => {
  const rawId = useId();
  const clipId = `mot-expand-reveal-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const e = clamp(applyEasing(clamp(progress), easing), 0, 1);

  const resolvedShape = shape ?? (bounds ? 'rect' : 'circle');
  const resolvedW = bounds ? bounds[2] : width;
  const resolvedH = bounds ? bounds[3] : height;
  const resolvedCx = origin ? origin[0] : bounds ? bounds[0] + bounds[2] / 2 : cx;
  const resolvedCy = origin ? origin[1] : bounds ? bounds[1] + bounds[3] / 2 : cy;

  const w = Math.max(0, axis === 'y' ? resolvedW : resolvedW * e);
  const h = Math.max(0, axis === 'x' ? resolvedH : resolvedH * e);

  return (
    <g className={className} style={style}>
      <defs>
        <clipPath id={clipId}>
          {resolvedShape === 'circle' ? (
            <circle cx={resolvedCx} cy={resolvedCy} r={Math.max(0, maxRadius * e).toFixed(2)} />
          ) : (
            <rect
              x={(resolvedCx - w / 2).toFixed(2)}
              y={(resolvedCy - h / 2).toFixed(2)}
              width={w.toFixed(2)}
              height={h.toFixed(2)}
            />
          )}
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>{children}</g>
    </g>
  );
};
