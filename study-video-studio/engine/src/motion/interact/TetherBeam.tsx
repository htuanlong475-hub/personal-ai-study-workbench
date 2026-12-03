import React from 'react';
import { C, LW } from '../../theme';
import { alpha } from '../../lib/color';
import { clamp, lerp, prog } from '../../lib/anim';
import { applyEasing, easeSnapOut } from '../curves';
import type { MotionBaseProps, Point2D } from '../types';

export interface TetherBeamProps extends MotionBaseProps {
  /** Emitter / receptor anchor `[x, y]`. */
  from: Point2D;
  /** Target capture position `[x, y]`. */
  to: Point2D;
  /** Primary beam color token. */
  color?: string;
  /** Corner bracket half-size around target (px). */
  lockRadius?: number;
  /** Beam stroke width. */
  strokeWidth?: number;
  /** Keep beam locked instead of retracting in final phase. */
  hold?: boolean;
}

/**
 * MOT-TETHER-BEAM: Directional dashed energy tether + geometric corner capture lock.
 * - [0.00, 0.42]: rapidly shoots beam from `from` to `to`
 * - [0.34, 0.62]: snaps 4 corner capture brackets around `to`
 * - [0.64, 1.00]: smoothly retracts beam and fades brackets as target is pulled in
 */
export const TetherBeam: React.FC<TetherBeamProps> = ({
  progress,
  easing = 'snapOut',
  from,
  to,
  color = C.teal,
  lockRadius = 28,
  strokeWidth = LW.base,
  hold = false,
  className,
  style,
}) => {
  const p = clamp(progress);
  if (p <= 0.001) return null;

  const shoot = applyEasing(prog(p, 0, 0.42), easing);
  const lockIn = easeSnapOut(prog(p, 0.3, 0.58));
  const retract = hold ? 0 : easeSnapOut(prog(p, 0.64, 1.0));

  const endX = lerp(from[0], to[0], shoot);
  const endY = lerp(from[1], to[1], shoot);
  const curEndX = lerp(endX, from[0], retract);
  const curEndY = lerp(endY, from[1], retract);

  const beamOpacity = clamp(1 - retract * 0.95, 0, 1);
  const dashOffset = -p * 64;

  // 4 corner lock brackets around target `to`
  const r = lerp(lockRadius * 1.65, lockRadius, lockIn) * (1 - retract * 0.25);
  const arm = Math.max(7, lockRadius * 0.38);
  const bracketOpacity = clamp(lockIn * (1 - retract * 1.15), 0, 1);
  const tx = to[0];
  const ty = to[1];

  const corners = [
    `M ${(tx - r).toFixed(2)} ${(ty - r + arm).toFixed(2)} L ${(tx - r).toFixed(2)} ${(ty - r).toFixed(2)} L ${(tx - r + arm).toFixed(2)} ${(ty - r).toFixed(2)}`,
    `M ${(tx + r - arm).toFixed(2)} ${(ty - r).toFixed(2)} L ${(tx + r).toFixed(2)} ${(ty - r).toFixed(2)} L ${(tx + r).toFixed(2)} ${(ty - r + arm).toFixed(2)}`,
    `M ${(tx + r).toFixed(2)} ${(ty + r - arm).toFixed(2)} L ${(tx + r).toFixed(2)} ${(ty + r).toFixed(2)} L ${(tx + r - arm).toFixed(2)} ${(ty + r).toFixed(2)}`,
    `M ${(tx - r + arm).toFixed(2)} ${(ty + r).toFixed(2)} L ${(tx - r).toFixed(2)} ${(ty + r).toFixed(2)} L ${(tx - r).toFixed(2)} ${(ty + r - arm).toFixed(2)}`,
  ];

  return (
    <g className={className} style={style}>
      {beamOpacity > 0.01 ? (
        <g opacity={beamOpacity}>
          {/* Soft under-glow */}
          <line
            x1={from[0]}
            y1={from[1]}
            x2={curEndX.toFixed(2)}
            y2={curEndY.toFixed(2)}
            stroke={alpha(color, 0.26)}
            strokeWidth={strokeWidth * 2.6}
            strokeLinecap="round"
          />
          {/* High-speed dashed core beam */}
          <line
            x1={from[0]}
            y1={from[1]}
            x2={curEndX.toFixed(2)}
            y2={curEndY.toFixed(2)}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray="10 6"
            strokeDashoffset={dashOffset.toFixed(2)}
            strokeLinecap="round"
          />
          {/* Emitter node */}
          <circle
            cx={from[0]}
            cy={from[1]}
            r={strokeWidth * 1.4}
            fill={color}
            stroke={C.ink}
            strokeWidth={LW.hairline}
          />
        </g>
      ) : null}

      {bracketOpacity > 0.01 ? (
        <g opacity={bracketOpacity}>
          {corners.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke={color}
              strokeWidth={LW.base}
              strokeLinecap="square"
            />
          ))}
        </g>
      ) : null}
    </g>
  );
};
