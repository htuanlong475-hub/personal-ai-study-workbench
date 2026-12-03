import React from 'react';
import { C, LW } from '../../theme';
import { alpha } from '../../lib/color';
import { clamp, lerp, polarDeg, prog } from '../../lib/anim';
import { applyEasing, pulseBell } from '../curves';
import type { MotionBaseProps, Point2D } from '../types';

export interface DockLockProps extends MotionBaseProps {
  /** Starting dock approach position `[x, y]`. */
  from: Point2D;
  /** Locked target binding position `[x, y]`. */
  to: Point2D;
  /** Highlight arc color rendered at the binding seam on lock. */
  seamColor?: string;
  /** Radius of the contact seam highlight arc (px). */
  seamRadius?: number;
  /** Center angle of seam highlight arc in degrees (defaults to facing approach direction). */
  seamAngleDeg?: number;
  /** Angular span of seam highlight arc in degrees. */
  seamArcSpanDeg?: number;
  /** Micro-compression amplitude at impact (0..0.12, default 0.055). */
  compress?: number;
  /** Optional initial rotation before aligning to 0 deg at lock. */
  rotateFrom?: number;
  children?: React.ReactNode;
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const [sx, sy] = polarDeg(cx, cy, r, startDeg);
  const [ex, ey] = polarDeg(cx, cy, r, endDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 ${largeArc} 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
}

/**
 * MOT-DOCK-LOCK: Molecular recognition & mechanical docking container.
 * Flies from `from` to `to` with `easeMechLock`, triggers subtle contact compression,
 * and flashes a crisp highlight seam arc along the binding interface.
 */
export const DockLock: React.FC<DockLockProps> = ({
  progress,
  easing = 'mechLock',
  from,
  to,
  seamColor = C.yellow,
  seamRadius = 34,
  seamAngleDeg,
  seamArcSpanDeg = 110,
  compress = 0.055,
  rotateFrom = 0,
  className,
  style,
  children,
}) => {
  const p = clamp(progress);
  const e = applyEasing(p, easing);

  const x = lerp(from[0], to[0], e);
  const y = lerp(from[1], to[1], e);
  const rot = lerp(rotateFrom, 0, clamp(e, 0, 1.05));

  // Contact pulse peaks right after rapid arrival (~0.62..0.92)
  const hitPulse = pulseBell(prog(p, 0.54, 0.94));
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const approachDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const seamCenter = seamAngleDeg !== undefined ? seamAngleDeg : approachDeg;

  const compAmt = hitPulse * clamp(compress, 0, 0.14);
  const sx = 1 - compAmt;
  const sy = 1 + compAmt * 0.72;

  const halfSpan = seamArcSpanDeg / 2;
  const arcD = describeArc(
    to[0],
    to[1],
    seamRadius + hitPulse * 5,
    seamCenter - halfSpan,
    seamCenter + halfSpan
  );
  const innerArcD = describeArc(
    to[0],
    to[1],
    Math.max(8, seamRadius - 4),
    seamCenter - halfSpan * 0.72,
    seamCenter + halfSpan * 0.72
  );

  const [tickA1x, tickA1y] = polarDeg(to[0], to[1], seamRadius + 2, seamCenter - halfSpan);
  const [tickA2x, tickA2y] = polarDeg(to[0], to[1], seamRadius + 10 + hitPulse * 6, seamCenter - halfSpan);
  const [tickB1x, tickB1y] = polarDeg(to[0], to[1], seamRadius + 2, seamCenter + halfSpan);
  const [tickB2x, tickB2y] = polarDeg(to[0], to[1], seamRadius + 10 + hitPulse * 6, seamCenter + halfSpan);

  return (
    <g className={className} style={style}>
      <g
        transform={`translate(${x.toFixed(2)}, ${y.toFixed(2)}) rotate(${approachDeg.toFixed(2)}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) rotate(${(-approachDeg + rot).toFixed(2)})`}
      >
        {children}
      </g>

      {hitPulse > 0.01 ? (
        <g opacity={hitPulse}>
          <path
            d={arcD}
            fill="none"
            stroke={seamColor}
            strokeWidth={LW.mid + hitPulse * 2}
            strokeLinecap="round"
          />
          <path
            d={innerArcD}
            fill="none"
            stroke={alpha(C.white, 0.9)}
            strokeWidth={LW.thin}
            strokeLinecap="round"
          />
          <line
            x1={tickA1x.toFixed(2)}
            y1={tickA1y.toFixed(2)}
            x2={tickA2x.toFixed(2)}
            y2={tickA2y.toFixed(2)}
            stroke={seamColor}
            strokeWidth={LW.thin}
            strokeLinecap="round"
          />
          <line
            x1={tickB1x.toFixed(2)}
            y1={tickB1y.toFixed(2)}
            x2={tickB2x.toFixed(2)}
            y2={tickB2y.toFixed(2)}
            stroke={seamColor}
            strokeWidth={LW.thin}
            strokeLinecap="round"
          />
        </g>
      ) : null}
    </g>
  );
};
