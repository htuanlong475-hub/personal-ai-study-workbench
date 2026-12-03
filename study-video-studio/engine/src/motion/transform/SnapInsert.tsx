import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { applyEasing, pulseBell } from '../curves';
import type { MotionBaseProps, MotionDirection, Point2D } from '../types';

export interface SnapInsertProps extends MotionBaseProps {
  from?: Point2D;
  to?: Point2D;
  /** Legacy directional insertion when `from`/`to` are omitted. */
  direction?: MotionDirection;
  /** Legacy insertion travel distance when `from`/`to` are omitted (default 150). */
  amount?: number;
  /** Legacy pivot point alias. */
  origin?: Point2D;
  rotateFrom?: number;
  rotateTo?: number;
  pivot?: Point2D;
  fade?: boolean;
  /** Subtle mechanical seat compression scale at contact (default 0.03). */
  seatCompress?: number;
  children?: React.ReactNode;
}

/**
 * MOT-SNAP-INSERT: Precision mechanical insertion along a vector with latch lock.
 */
export const SnapInsert: React.FC<SnapInsertProps> = ({
  progress,
  easing = 'mechLock',
  from,
  to,
  direction = 'down',
  amount = 150,
  origin,
  rotateFrom = 0,
  rotateTo = 0,
  pivot,
  fade = true,
  seatCompress = 0.03,
  className,
  style,
  children,
}) => {
  const resolvedTo: Point2D = to ?? [0, 0];
  const resolvedFrom: Point2D =
    from ??
    (() => {
      switch (direction) {
        case 'up':
          return [0, amount] as const;
        case 'left':
          return [-amount, 0] as const;
        case 'right':
          return [amount, 0] as const;
        case 'down':
        default:
          return [0, -amount] as const;
      }
    })();

  const p = clamp(progress);
  const e = applyEasing(p, easing);
  const x = lerp(resolvedFrom[0], resolvedTo[0], e);
  const y = lerp(resolvedFrom[1], resolvedTo[1], e);
  const rot = lerp(rotateFrom, rotateTo, e);
  const seat = pulseBell(clamp((p - 0.55) / 0.35, 0, 1)) * seatCompress;
  const sx = 1 + seat * 0.7;
  const sy = 1 - seat;
  const opacity = fade ? clamp(p * 5, 0, 1) : 1;

  const resolvedPivot = pivot ?? origin;
  const px = resolvedPivot ? resolvedPivot[0] : 0;
  const py = resolvedPivot ? resolvedPivot[1] : 0;
  const transform =
    px === 0 && py === 0
      ? `translate(${x.toFixed(2)}, ${y.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`
      : `translate(${x.toFixed(2)}, ${y.toFixed(2)}) translate(${px}, ${py}) rotate(${rot.toFixed(2)}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) translate(${-px}, ${-py})`;

  return (
    <g transform={transform} opacity={opacity} className={className} style={style}>
      {children}
    </g>
  );
};
