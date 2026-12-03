import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { applyEasing } from '../curves';
import type { MotionBaseProps, Point2D } from '../types';

export interface SpinProps extends MotionBaseProps {
  cx?: number;
  cy?: number;
  /** Legacy/ergonomic rotation center `[cx, cy]` overriding `cx` and `cy`. */
  origin?: Point2D;
  /** Legacy direction flag; when `false` and `toDeg` is omitted, negates `turns`. */
  clockwise?: boolean;
  fromDeg?: number;
  toDeg?: number;
  turns?: number;
  children?: React.ReactNode;
}

/**
 * MOT-SPIN: Deterministic rotation around (cx, cy). Supports both angle range and turn count.
 */
export const Spin: React.FC<SpinProps> = ({
  progress,
  easing = 'snapOut',
  cx = 0,
  cy = 0,
  origin,
  clockwise = true,
  fromDeg = 0,
  toDeg,
  turns = 1,
  className,
  style,
  children,
}) => {
  const anchorX = origin ? origin[0] : cx;
  const anchorY = origin ? origin[1] : cy;
  const effectiveTurns = clockwise === false ? -turns : turns;
  const e = applyEasing(clamp(progress), easing);
  const endDeg = toDeg !== undefined ? toDeg : fromDeg + effectiveTurns * 360;
  const angle = lerp(fromDeg, endDeg, e);

  return (
    <g
      transform={`rotate(${angle.toFixed(2)}, ${anchorX.toFixed(2)}, ${anchorY.toFixed(2)})`}
      className={className}
      style={style}
    >
      {children}
    </g>
  );
};
