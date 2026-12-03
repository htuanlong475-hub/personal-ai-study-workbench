import React, { useId } from 'react';
import { C, LW } from '../../theme';
import { clamp, lerp, prog } from '../../lib/anim';
import { applyEasing, easeSnapOut, pulseBell } from '../curves';
import type { MotionBaseProps, Point2D } from '../types';

export interface TransferArcProps extends MotionBaseProps {
  /** Transfer departure point `[x, y]`. */
  from: Point2D;
  /** Transfer landing point `[x, y]`. */
  to: Point2D;
  /** Parabolic Bezier control lift perpendicular to the chord (default `-90`, upward lift). */
  arcHeight?: number;
  /** Rotate `children` along the flight arc tangent (default `false`). */
  autoRotate?: boolean;
  /** Arc streak & arrival ping color token (default `C.yellow`). */
  trailColor?: string;
  /** Draw a sleek fading parabolic arc streak behind cargo during flight (default `true`). */
  showTrail?: boolean;
  /** Pop a crisp target arrival ring at `to` upon landing (default `true`). */
  showArrivalPing?: boolean;
  children: React.ReactNode;
}

/**
 * MOT-TRANSFER: Crisp 0.3–0.45s parabolic group/cargo handoff primitive.
 * Moves `children` along a quadratic Bezier arc from `from` to `to` with `easeSnapOut`,
 * draws a fading gradient arc streak during flight (`0.05..0.85`), and pops a target
 * arrival ping ring at `to` (`0.72..1.0`).
 */
export const TransferArc: React.FC<TransferArcProps> = ({
  progress,
  easing = 'snapOut',
  from,
  to,
  arcHeight = -90,
  autoRotate = false,
  trailColor = C.yellow,
  showTrail = true,
  showArrivalPing = true,
  className,
  style,
  children,
}) => {
  const rawId = useId();
  const gradId = `mot-transfer-grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const p = clamp(progress);
  const u = clamp(applyEasing(p, easing), 0, 1);

  // Quadratic Bezier control point: perpendicular lift oriented upward for horizontal transfers
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const chordLen = Math.hypot(dx, dy);
  let nx = chordLen > 1e-4 ? -dy / chordLen : 0;
  let ny = chordLen > 1e-4 ? dx / chordLen : 1;
  if (Math.abs(dx) >= Math.abs(dy) && ny < 0) {
    nx = -nx;
    ny = -ny;
  }

  const cx = (from[0] + to[0]) * 0.5 + nx * arcHeight;
  const cy = (from[1] + to[1]) * 0.5 + ny * arcHeight;

  const evalArc = (t: number): [number, number] => {
    const mt = 1 - t;
    return [
      mt * mt * from[0] + 2 * mt * t * cx + t * t * to[0],
      mt * mt * from[1] + 2 * mt * t * cy + t * t * to[1],
    ];
  };

  const [headX, headY] = evalArc(u);
  const tangentX = 2 * (1 - u) * (cx - from[0]) + 2 * u * (to[0] - cx);
  const tangentY = 2 * (1 - u) * (cy - from[1]) + 2 * u * (to[1] - cy);
  const angleDeg = (Math.atan2(tangentY, tangentX) * 180) / Math.PI;

  // Fading arc trail during [0.05..0.85]
  const tailU = Math.max(0, u - 0.28);
  const [tailX, tailY] = evalArc(tailU);
  const trailOpacity = showTrail && u > 0.01 ? pulseBell(prog(p, 0.05, 0.85)) * 0.9 : 0;
  let trailD = '';
  if (trailOpacity > 0.01 && u - tailU > 1e-4) {
    const steps = 14;
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const st = tailU + ((u - tailU) * i) / steps;
      const [sx, sy] = evalArc(st);
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx.toFixed(2)} ${sy.toFixed(2)}`);
    }
    trailD = pts.join(' ');
  }

  // Arrival ping at `to` during [0.72..1.00]
  const pingRaw = prog(p, 0.72, 1.0);
  const pingE = easeSnapOut(pingRaw);
  const pingOpacity = showArrivalPing && pingRaw > 0.005 && pingRaw < 0.995 ? clamp(1 - pingRaw, 0, 1) * 0.92 : 0;
  const pingR = lerp(10, 44, pingE);

  const transform = autoRotate
    ? `translate(${headX.toFixed(2)}, ${headY.toFixed(2)}) rotate(${angleDeg.toFixed(2)})`
    : `translate(${headX.toFixed(2)}, ${headY.toFixed(2)})`;

  return (
    <g className={className} style={style}>
      {trailD ? (
        <defs>
          <linearGradient
            id={gradId}
            gradientUnits="userSpaceOnUse"
            x1={tailX.toFixed(2)}
            y1={tailY.toFixed(2)}
            x2={headX.toFixed(2)}
            y2={headY.toFixed(2)}
          >
            <stop offset="0%" stopColor={trailColor} stopOpacity={0} />
            <stop offset="100%" stopColor={trailColor} stopOpacity={0.88} />
          </linearGradient>
        </defs>
      ) : null}

      {trailD ? (
        <path
          d={trailD}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={LW.mid}
          strokeLinecap="round"
          opacity={trailOpacity}
        />
      ) : null}

      <g transform={transform}>{children}</g>

      {pingOpacity > 0.01 ? (
        <g opacity={pingOpacity}>
          <circle
            cx={to[0]}
            cy={to[1]}
            r={pingR.toFixed(2)}
            fill="none"
            stroke={trailColor}
            strokeWidth={Math.max(LW.hairline, lerp(LW.mid, LW.hairline, pingE)).toFixed(2)}
          />
          <circle
            cx={to[0]}
            cy={to[1]}
            r={(pingR * 0.52).toFixed(2)}
            fill="none"
            stroke={C.ink}
            strokeWidth={LW.hairline}
            strokeDasharray="5 4"
          />
        </g>
      ) : null}
    </g>
  );
};
