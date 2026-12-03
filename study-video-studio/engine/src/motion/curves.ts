/**
 * V11 Motion V2+ — Fast-Paced Deterministic Curves, HyperFrames Exponential Seams & Cascade Choreographer
 *
 * Design philosophy:
 * - Fast spine (0.25–0.5s crisp arrival)
 * - Mechanical precision & critically-damped springs over jelly bounce
 * - 100% pure & deterministic from normalized progress t in [0, 1]
 */

import { useEffect, useLayoutEffect } from 'react';
import type gsap from 'gsap';
import {
  clamp,
  easeInOutQuad,
  easeInQuad,
  easeOutQuad,
  prog,
  smoothstep,
} from '../lib/anim';
import type {
  CascadeResult,
  CascadeSchema,
  EasingFn,
  MotionEasing,
} from './types';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const EXP10_NORM = 1 - Math.pow(2, -10);
const SPRING_SMOOTH_K = 11;
const SPRING_SMOOTH_NORM = 1 - (1 + SPRING_SMOOTH_K) * Math.exp(-SPRING_SMOOTH_K);

/**
 * HyperFrames mirrored exponential ease-out:
 * Rapid ballistic launch with ultra-long crisp settling tail; normalized to hit exact 1.0.
 */
export function easeEO(t: number): number {
  const x = clamp(t);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return (1 - Math.pow(2, -10 * x)) / EXP10_NORM;
}

/**
 * HyperFrames mirrored exponential ease-in (`1 - easeEO(1 - t)`):
 * Exact velocity mirror of `easeEO` for matched-velocity outgoing cut seams.
 */
export function easeEI(t: number): number {
  const x = clamp(t);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - easeEO(1 - x);
}

/**
 * High-damping spring response (`damping ~ 200` feel, zero overshoot):
 * Critically damped analytical step response normalized to [0, 1].
 */
export function springSmooth(t: number): number {
  const x = clamp(t);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const k = SPRING_SMOOTH_K;
  return (1 - (1 + k * x) * Math.exp(-k * x)) / SPRING_SMOOTH_NORM;
}

/**
 * Deterministic GSAP bridge: forces a paused GSAP timeline to normalized `u ∈ [0, 1]`.
 */
export function useNormalizedGsap(
  tl: gsap.core.Timeline | null | undefined,
  u: number,
): void {
  const progress = clamp(u);
  useIsomorphicLayoutEffect(() => {
    if (!tl) return;
    tl.pause();
    tl.progress(progress, true);
  }, [tl, progress]);
}

/**
 * Quintic/exponential hard-stop curve:
 * Completes ~80% of displacement in the first 25% of time (1 - 0.75^5.6 ≈ 0.800),
 * then brakes cleanly to zero velocity at t = 1.
 */
export function easeSnapOut(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 5.6);
}

/**
 * Precision mechanical latch-lock curve:
 * - [0.00, 0.60]: ballistic arrival into a restrained +3.5% mechanical engagement bite (1.035)
 * - [0.60, 0.84]: crisp seat-back micro-rebound to 0.994
 * - [0.84, 1.00]: dead-stop lock at 1.000 (zero jelly oscillation)
 */
export function easeMechLock(t: number): number {
  const x = clamp(t);
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  if (x < 0.6) {
    const u = x / 0.6;
    const arrive = 1 - Math.pow(1 - u, 4.2);
    return 1.035 * arrive;
  }
  if (x < 0.84) {
    const u = (x - 0.6) / 0.24;
    const s = smoothstep(u);
    return 1.035 + (0.994 - 1.035) * s;
  }
  const u = (x - 0.84) / 0.16;
  const s = smoothstep(u);
  return 0.994 + (1 - 0.994) * s;
}

/**
 * Dual-end wind-up whip curve (quintic in-out):
 * Builds tension briefly at start, whips rapidly through the middle 50%,
 * and brakes cleanly into target — ideal for 0.35–0.5s cross-compartment pans.
 */
export function easeWhip(t: number): number {
  const x = clamp(t);
  return x < 0.5
    ? 16 * Math.pow(x, 5)
    : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

/**
 * Reverse micro-anticipation followed by high-velocity snap:
 * - [0.00, 0.18]: pulls back -4% (-0.04) with smooth acceleration
 * - [0.18, 1.00]: launches from -0.04 to 1.00 via easeSnapOut
 */
export function easeAnticipateSnap(t: number): number {
  const x = clamp(t);
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  if (x < 0.18) {
    const u = x / 0.18;
    return -0.04 * Math.sin(u * Math.PI * 0.5);
  }
  const u = (x - 0.18) / 0.82;
  return -0.04 + 1.04 * easeSnapOut(u);
}

/**
 * Smooth C1 bell pulse (0 -> 1 -> 0):
 * Peaks at 1.0 when t = 0.5, zero slope at both ends.
 * Ideal for contact flashes, seam highlights, and elastic compression recovery.
 */
export function pulseBell(t: number): number {
  const x = clamp(t);
  const s = Math.sin(Math.PI * x);
  return s * s;
}

const EASING_MAP: Record<MotionEasing, EasingFn> = {
  linear: (t) => clamp(t),
  easeInQuad,
  easeOutQuad,
  easeInOutQuad,
  smoothstep: (t) => smoothstep(t),
  snapOut: easeSnapOut,
  mechLock: easeMechLock,
  whip: easeWhip,
  anticipateSnap: easeAnticipateSnap,
  pulseBell,
  easeEO,
  easeEI,
  springSmooth,
};

export function resolveEasing(easing: MotionEasing = 'snapOut'): EasingFn {
  return EASING_MAP[easing] ?? easeSnapOut;
}

export function applyEasing(t: number, easing: MotionEasing = 'snapOut'): number {
  return resolveEasing(easing)(t);
}

/**
 * Single-shot combo choreographer `cascade(u, steps, defaultEasing)`.
 *
 * Slices a shot's normalized progress `u in [0, 1]` into overlapping fast-paced
 * micro-actions, returning each step's eased local progress in [0, 1].
 */
export function cascade<T extends CascadeSchema>(
  u: number,
  steps: T,
  defaultEasing: MotionEasing = 'snapOut',
): CascadeResult<T> {
  const out = {} as CascadeResult<T>;
  for (const key in steps) {
    if (Object.prototype.hasOwnProperty.call(steps, key)) {
      const spec = steps[key];
      const start = spec[0];
      const end = spec[1];
      const easing = spec[2] ?? defaultEasing;
      out[key] = applyEasing(prog(u, start, end), easing);
    }
  }
  return out;
}
