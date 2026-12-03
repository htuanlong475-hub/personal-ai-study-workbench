import React from 'react';
import { C, LW } from '../../theme';
import { alpha } from '../../lib/color';
import { clamp, lerp, polarDeg, prog } from '../../lib/anim';
import { applyEasing, easeAnticipateSnap, pulseBell } from '../curves';
import type { MotionBaseProps } from '../types';

export interface SlashCleaveProps extends MotionBaseProps {
  /** Cleavage site X. */
  x: number;
  /** Cleavage site Y. */
  y: number;
  /** Left/upstream fragment rendered before & after cleavage. */
  leftPart: React.ReactNode;
  /** Right/downstream fragment rendered before & after cleavage. */
  rightPart: React.ReactNode;
  /** Diagonal slash angle in degrees (default -38°). */
  angleDeg?: number;
  /** Length of the cleavage light blade (px). */
  bladeLength?: number;
  /** Separation distance for each cleaved fragment (px). */
  splitDistance?: number;
  /** Outward tilt angle applied to each fragment on recoil (deg). */
  tiltDeg?: number;
  /** Blade flash color token. */
  bladeColor?: string;
}

/**
 * MOT-SLASH-CLEAVE: Diagonal light blade sweeps sharply across `(x, y)` while
 * snapping `leftPart` and `rightPart` apart with crisp outward micro-tilt.
 */
export const SlashCleave: React.FC<SlashCleaveProps> = ({
  progress,
  easing = 'snapOut',
  x,
  y,
  leftPart,
  rightPart,
  angleDeg = -38,
  bladeLength = 128,
  splitDistance = 38,
  tiltDeg = 8,
  bladeColor = C.red,
  className,
  style,
}) => {
  const p = clamp(progress);

  // Phase 1: blade sweeps across [0.00, 0.42]
  const slashU = applyEasing(prog(p, 0, 0.42), easing);
  const slashGlow = pulseBell(prog(p, 0.02, 0.56));

  // Phase 2: fragments snap apart starting right as blade crosses center [0.22, 1.00]
  const splitU = easeAnticipateSnap(prog(p, 0.22, 0.96));
  const dist = lerp(0, splitDistance, splitU);
  const tilt = lerp(0, tiltDeg, splitU);

  // Separation vector perpendicular to blade
  const normalDeg = angleDeg + 90;
  const [leftDx, leftDy] = polarDeg(0, 0, dist, normalDeg + 180);
  const [rightDx, rightDy] = polarDeg(0, 0, dist, normalDeg);

  // Blade segment endpoints sweeping from -0.5*L to +0.5*L
  const headOffset = lerp(-bladeLength * 0.5, bladeLength * 0.5, slashU);
  const tailOffset = lerp(-bladeLength * 0.5, bladeLength * 0.5, Math.max(0, slashU - 0.55));
  const [bx1, by1] = polarDeg(x, y, tailOffset, angleDeg);
  const [bx2, by2] = polarDeg(x, y, headOffset, angleDeg);

  return (
    <g className={className} style={style}>
      <g
        transform={`translate(${leftDx.toFixed(2)}, ${leftDy.toFixed(2)}) rotate(${(-tilt).toFixed(2)}, ${x}, ${y})`}
      >
        {leftPart}
      </g>
      <g
        transform={`translate(${rightDx.toFixed(2)}, ${rightDy.toFixed(2)}) rotate(${tilt.toFixed(2)}, ${x}, ${y})`}
      >
        {rightPart}
      </g>

      {slashGlow > 0.01 ? (
        <g opacity={slashGlow}>
          {/* Outer kinetic blade halo */}
          <line
            x1={bx1.toFixed(2)}
            y1={by1.toFixed(2)}
            x2={bx2.toFixed(2)}
            y2={by2.toFixed(2)}
            stroke={alpha(bladeColor, 0.35)}
            strokeWidth={LW.frame * 1.4}
            strokeLinecap="round"
          />
          {/* Crisp red/accent slash edge */}
          <line
            x1={bx1.toFixed(2)}
            y1={by1.toFixed(2)}
            x2={bx2.toFixed(2)}
            y2={by2.toFixed(2)}
            stroke={bladeColor}
            strokeWidth={LW.mid}
            strokeLinecap="round"
          />
          {/* White-hot core */}
          <line
            x1={bx1.toFixed(2)}
            y1={by1.toFixed(2)}
            x2={bx2.toFixed(2)}
            y2={by2.toFixed(2)}
            stroke={C.white}
            strokeWidth={LW.hairline}
            strokeLinecap="round"
          />
          {/* Center spark diamond */}
          <circle
            cx={x}
            cy={y}
            r={(4 + slashGlow * 7).toFixed(2)}
            fill={C.yellow}
            stroke={C.ink}
            strokeWidth={LW.hairline}
          />
        </g>
      ) : null}
    </g>
  );
};
