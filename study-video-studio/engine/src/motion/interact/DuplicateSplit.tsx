import React from 'react';
import { C, LW } from '../../theme';
import { alpha } from '../../lib/color';
import { clamp, lerp, prog } from '../../lib/anim';
import { applyEasing, pulseBell } from '../curves';
import type { MotionBaseProps, Point2D } from '../types';

export interface DuplicateSplitProps extends MotionBaseProps {
  /** Separation vector from original to clone `[dx, dy]` (default `[160, 0]`). */
  offset?: Point2D;
  /** If true (default), original shifts `-offset/2` and clone shifts `+offset/2`; otherwise original stays at `[0, 0]` and clone moves to `offset`. */
  symmetric?: boolean;
  /** Replication ring & tether bridge accent color (default `C.teal`). */
  bridgeColor?: string;
  /** Show Bauhaus dashed replication tether lines during split (default `true`). */
  showBridge?: boolean;
  /** Replication flash / bridge anchor `[x, y]` (default `[0, 0]`). */
  origin?: Point2D;
  children: React.ReactNode;
}

/**
 * MOT-DUPLICATE: Crisp 0.35–0.5s biological/conceptual replication primitive.
 * - [0.00, 0.22]: subtle energize scale pulse (`1 -> 1.04 -> 1`) + bright replication ring at `origin`
 * - [0.15, 1.00]: original and cloned `children` cleanly separate via `mechLock` while 3 Bauhaus
 *   dashed replication tether lines stretch and fade out (`pulseBell`), locking both copies in place.
 */
export const DuplicateSplit: React.FC<DuplicateSplitProps> = ({
  progress,
  easing = 'mechLock',
  offset = [160, 0],
  symmetric = true,
  bridgeColor = C.teal,
  showBridge = true,
  origin = [0, 0],
  className,
  style,
  children,
}) => {
  const p = clamp(progress);

  // Phase 1: energize pulse (0..0.22) + replication origin ring (0..0.55)
  const energizePulse = pulseBell(prog(p, 0, 0.22));
  const energizeScale = 1 + 0.04 * energizePulse;
  const ringU = prog(p, 0, 0.55);
  const ringOpacity = pulseBell(ringU) * 0.92;
  const ringR = lerp(16, 62, ringU);

  // Phase 2: mechanical split separation (0.15..1.00)
  const sepU = applyEasing(prog(p, 0.15, 1.0), easing);
  const origTx = symmetric ? -offset[0] * 0.5 * sepU : 0;
  const origTy = symmetric ? -offset[1] * 0.5 * sepU : 0;
  const cloneTx = symmetric ? offset[0] * 0.5 * sepU : offset[0] * sepU;
  const cloneTy = symmetric ? offset[1] * 0.5 * sepU : offset[1] * sepU;

  const cloneOpacity = clamp(prog(p, 0.12, 0.3), 0, 1);

  // Replication tether lines stretching between original and clone anchor
  const ox = origin[0];
  const oy = origin[1];
  const ax = ox + origTx;
  const ay = oy + origTy;
  const bx = ox + cloneTx;
  const by = oy + cloneTy;
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  const bridgeOpacity = showBridge && dist > 4 ? pulseBell(prog(p, 0.15, 0.92)) : 0;
  const nx = dist > 1e-4 ? -dy / dist : 0;
  const ny = dist > 1e-4 ? dx / dist : 1;
  const laneOffsets = [-12, 0, 12];

  const pulseTransform =
    ox === 0 && oy === 0
      ? `scale(${energizeScale.toFixed(4)})`
      : `translate(${ox.toFixed(2)}, ${oy.toFixed(2)}) scale(${energizeScale.toFixed(4)}) translate(${(-ox).toFixed(2)}, ${(-oy).toFixed(2)})`;

  return (
    <g className={className} style={style}>
      {/* Replication tether bridge lines */}
      {bridgeOpacity > 0.01 ? (
        <g opacity={bridgeOpacity}>
          {laneOffsets.map((lane, idx) => (
            <line
              key={idx}
              x1={(ax + nx * lane).toFixed(2)}
              y1={(ay + ny * lane).toFixed(2)}
              x2={(bx + nx * lane).toFixed(2)}
              y2={(by + ny * lane).toFixed(2)}
              stroke={idx === 1 ? bridgeColor : alpha(bridgeColor, 0.65)}
              strokeWidth={idx === 1 ? LW.base : LW.hairline}
              strokeDasharray={idx === 1 ? '10 6' : '5 7'}
              strokeLinecap="round"
            />
          ))}
          <circle
            cx={ax.toFixed(2)}
            cy={ay.toFixed(2)}
            r={4}
            fill={bridgeColor}
            stroke={C.ink}
            strokeWidth={LW.hairline}
          />
          <circle
            cx={bx.toFixed(2)}
            cy={by.toFixed(2)}
            r={4}
            fill={bridgeColor}
            stroke={C.ink}
            strokeWidth={LW.hairline}
          />
        </g>
      ) : null}

      {/* Original copy */}
      <g transform={`translate(${origTx.toFixed(2)}, ${origTy.toFixed(2)}) ${pulseTransform}`}>
        {children}
      </g>

      {/* Cloned copy */}
      {cloneOpacity > 0.005 ? (
        <g
          transform={`translate(${cloneTx.toFixed(2)}, ${cloneTy.toFixed(2)})`}
          opacity={cloneOpacity}
        >
          {children}
        </g>
      ) : null}

      {/* Origin replication flash ring */}
      {ringOpacity > 0.01 ? (
        <g opacity={ringOpacity}>
          <circle
            cx={ox}
            cy={oy}
            r={ringR.toFixed(2)}
            fill="none"
            stroke={bridgeColor}
            strokeWidth={Math.max(LW.hairline, lerp(LW.mid, LW.hairline, ringU)).toFixed(2)}
          />
          <circle
            cx={ox}
            cy={oy}
            r={(ringR * 0.56).toFixed(2)}
            fill="none"
            stroke={C.white}
            strokeWidth={LW.hairline}
            strokeDasharray="6 5"
          />
        </g>
      ) : null}
    </g>
  );
};
