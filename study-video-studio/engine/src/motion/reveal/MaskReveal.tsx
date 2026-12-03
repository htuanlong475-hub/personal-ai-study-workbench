import React, { useId } from 'react';
import { clamp } from '../../lib/anim';
import { applyEasing } from '../curves';
import type { MotionBaseProps, MotionDirection } from '../types';

export interface MaskRevealProps extends MotionBaseProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  /** Legacy bounding box `[x, y, width, height]` overriding individual `x/y/width/height`. */
  bounds?: readonly [number, number, number, number];
  direction?: MotionDirection;
  children?: React.ReactNode;
}

/**
 * MOT-MASK-REVEAL: Directional SVG clipPath wipe reveal using React.useId().
 */
export const MaskReveal: React.FC<MaskRevealProps> = ({
  progress,
  easing = 'snapOut',
  x = 0,
  y = 0,
  width = 1920,
  height = 1080,
  bounds,
  direction = 'right',
  className,
  style,
  children,
}) => {
  const rawId = useId();
  const clipId = `mot-mask-reveal-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const e = clamp(applyEasing(clamp(progress), easing), 0, 1);

  const bx = bounds ? bounds[0] : x;
  const by = bounds ? bounds[1] : y;
  const bw = bounds ? bounds[2] : width;
  const bh = bounds ? bounds[3] : height;

  let rx = bx;
  let ry = by;
  let rw = bw;
  let rh = bh;

  switch (direction) {
    case 'right':
      rw = bw * e;
      break;
    case 'left':
      rw = bw * e;
      rx = bx + bw - rw;
      break;
    case 'down':
      rh = bh * e;
      break;
    case 'up':
      rh = bh * e;
      ry = by + bh - rh;
      break;
  }

  return (
    <g className={className} style={style}>
      <defs>
        <clipPath id={clipId}>
          <rect
            x={rx.toFixed(2)}
            y={ry.toFixed(2)}
            width={Math.max(0, rw).toFixed(2)}
            height={Math.max(0, rh).toFixed(2)}
          />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>{children}</g>
    </g>
  );
};
