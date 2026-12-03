import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { applyEasing } from '../curves';
import type { MotionBaseProps, Point2D } from '../types';

export interface ScaleInProps extends MotionBaseProps {
  cx?: number;
  cy?: number;
  /** Legacy/ergonomic anchor point `[cx, cy]` overriding `cx` and `cy`. */
  origin?: Point2D;
  from?: number;
  to?: number;
  fade?: boolean;
  children?: React.ReactNode;
}

/**
 * MOT-SCALE-IN: Anchor-aware crisp scale entrance with optional mechanical latch easing.
 */
export const ScaleIn: React.FC<ScaleInProps> = ({
  progress,
  easing = 'mechLock',
  cx = 0,
  cy = 0,
  origin,
  from = 0.2,
  to = 1,
  fade = true,
  className,
  style,
  children,
}) => {
  const anchorX = origin ? origin[0] : cx;
  const anchorY = origin ? origin[1] : cy;
  const p = clamp(progress);
  const e = applyEasing(p, easing);
  const s = Math.max(0.001, lerp(from, to, e));
  const opacity = fade ? clamp(p * 4, 0, 1) : 1;

  const transform =
    anchorX === 0 && anchorY === 0
      ? `scale(${s.toFixed(4)})`
      : `translate(${anchorX.toFixed(2)}, ${anchorY.toFixed(2)}) scale(${s.toFixed(4)}) translate(${(-anchorX).toFixed(2)}, ${(-anchorY).toFixed(2)})`;

  return (
    <g transform={transform} opacity={opacity} className={className} style={style}>
      {children}
    </g>
  );
};
