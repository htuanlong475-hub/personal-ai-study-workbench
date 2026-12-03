import React from 'react';
import { C, LW } from '../../theme';
import { alpha } from '../../lib/color';
import { clamp, hash, lerp } from '../../lib/anim';
import { applyEasing } from '../curves';
import type { MotionBaseProps, Point2D } from '../types';

export interface ParticleStreamProps extends MotionBaseProps {
  /** Upstream source zone center `[x, y]`. */
  from: Point2D;
  /** Narrow channel pore / throat center `[x, y]`. */
  throat: Point2D;
  /** Downstream diffusion chamber center `[x, y]`. */
  to: Point2D;
  /** Total deterministic particle count. */
  count?: number;
  /** Deterministic hash seed. */
  seed?: number;
  /** Primary ion/molecule color token. */
  color?: string;
  /** Secondary highlight color token. */
  secondaryColor?: string;
  /** Lateral spread radius at `from` (px). */
  spreadIn?: number;
  /** Lateral spread radius at `to` (px). */
  spreadOut?: number;
  /** Constriction radius at `throat` (px). */
  throatWidth?: number;
  /** Base particle radius (px). */
  particleRadius?: number;
  /** Show subtle directional speed tails on particles. */
  trails?: boolean;
}

/**
 * MOT-PARTICLE-STREAM: Deterministic high-velocity ion/molecule flux funneling
 * from `from` through narrow `throat` and fanning out into `to`.
 * 100% pure via `hash(i, seed)` — zero non-deterministic PRNG.
 */
export const ParticleStream: React.FC<ParticleStreamProps> = ({
  progress,
  easing = 'easeOutQuad',
  from,
  throat,
  to,
  count = 18,
  seed = 101,
  color = C.blue,
  secondaryColor = C.teal,
  spreadIn = 68,
  spreadOut = 105,
  throatWidth = 10,
  particleRadius = 5.5,
  trails = true,
  className,
  style,
}) => {
  const p = clamp(progress);
  if (p <= 0.001) return null;

  // Perpendicular unit vectors for entry and exit segments
  const inDx = throat[0] - from[0];
  const inDy = throat[1] - from[1];
  const inLen = Math.max(1e-4, Math.hypot(inDx, inDy));
  const inNx = -inDy / inLen;
  const inNy = inDx / inLen;

  const outDx = to[0] - throat[0];
  const outDy = to[1] - throat[1];
  const outLen = Math.max(1e-4, Math.hypot(outDx, outDy));
  const outNx = -outDy / outLen;
  const outNy = outDx / outLen;

  const total = Math.max(1, Math.floor(count));
  const nodes: React.ReactNode[] = [];

  for (let i = 0; i < total; i++) {
    const hLane = hash(i * 3 + 1, seed) * 2 - 1;
    const hDelay = hash(i * 3 + 2, seed) * 0.48;
    const hSize = 0.78 + hash(i * 3 + 3, seed) * 0.48;
    const hExitBias = (hash(i * 5 + 7, seed) * 2 - 1) * 0.35;

    // Each particle travels across [hDelay, hDelay + 0.52]
    const rawLocal = clamp((p - hDelay) / 0.52, 0, 1);
    if (rawLocal <= 0.001 || rawLocal >= 0.999) continue;

    const u = applyEasing(rawLocal, easing);

    const p0x = from[0] + inNx * hLane * spreadIn;
    const p0y = from[1] + inNy * hLane * spreadIn;
    const p1x = throat[0] + inNx * hLane * throatWidth;
    const p1y = throat[1] + inNy * hLane * throatWidth;
    const exitLane = clamp(hLane + hExitBias, -1.15, 1.15);
    const p2x = to[0] + outNx * exitLane * spreadOut;
    const p2y = to[1] + outNy * exitLane * spreadOut;

    // Quadratic Bezier through throat midpoint (control point adjusted so curve passes right through throat)
    const cx = 2 * p1x - 0.5 * (p0x + p2x);
    const cy = 2 * p1y - 0.5 * (p0y + p2y);

    const evalPos = (t: number): [number, number] => {
      const mt = 1 - t;
      return [
        mt * mt * p0x + 2 * mt * t * cx + t * t * p2x,
        mt * mt * p0y + 2 * mt * t * cy + t * t * p2y,
      ];
    };

    const [x, y] = evalPos(u);
    const [tx, ty] = evalPos(Math.max(0, u - 0.09));
    const fade = Math.min(1, rawLocal * 6, (1 - rawLocal) * 5);
    const r = particleRadius * hSize * lerp(0.85, 1.05, Math.sin(u * Math.PI));
    const fill = i % 3 === 0 ? secondaryColor : color;

    nodes.push(
      <g key={i} opacity={clamp(fade, 0, 1)}>
        {trails ? (
          <line
            x1={tx.toFixed(2)}
            y1={ty.toFixed(2)}
            x2={x.toFixed(2)}
            y2={y.toFixed(2)}
            stroke={alpha(fill, 0.5)}
            strokeWidth={Math.max(1.5, r * 0.72)}
            strokeLinecap="round"
          />
        ) : null}
        <circle
          cx={x.toFixed(2)}
          cy={y.toFixed(2)}
          r={r.toFixed(2)}
          fill={fill}
          stroke={C.ink}
          strokeWidth={LW.hairline}
        />
      </g>
    );
  }

  return (
    <g className={className} style={style}>
      {nodes}
    </g>
  );
};
