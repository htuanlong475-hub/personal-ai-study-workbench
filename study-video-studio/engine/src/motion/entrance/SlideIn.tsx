import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { applyEasing } from '../curves';
import type { MotionBaseProps, MotionDirection } from '../types';

export interface SlideInProps extends MotionBaseProps {
  direction?: MotionDirection;
  distance?: number;
  dx?: number;
  dy?: number;
  fade?: boolean;
  children?: React.ReactNode;
}

/**
 * MOT-SLIDE-IN: High-velocity directional slide with crisp snap-out braking.
 */
export const SlideIn: React.FC<SlideInProps> = ({
  progress,
  easing = 'snapOut',
  direction = 'up',
  distance = 48,
  dx,
  dy,
  fade = true,
  className,
  style,
  children,
}) => {
  const p = clamp(progress);
  const e = applyEasing(p, easing);

  let startX = 0;
  let startY = 0;
  if (dx !== undefined || dy !== undefined) {
    startX = dx ?? 0;
    startY = dy ?? 0;
  } else {
    switch (direction) {
      case 'left':
        startX = distance;
        break;
      case 'right':
        startX = -distance;
        break;
      case 'up':
        startY = distance;
        break;
      case 'down':
        startY = -distance;
        break;
    }
  }

  const tx = lerp(startX, 0, e);
  const ty = lerp(startY, 0, e);
  const opacity = fade ? clamp(p * 3.5, 0, 1) : 1;

  return (
    <g
      transform={`translate(${tx.toFixed(2)}, ${ty.toFixed(2)})`}
      opacity={opacity}
      className={className}
      style={style}
    >
      {children}
    </g>
  );
};
