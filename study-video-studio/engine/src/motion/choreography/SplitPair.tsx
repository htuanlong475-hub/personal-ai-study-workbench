import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { applyEasing } from '../curves';
import type { MotionBaseProps } from '../types';

export interface SplitPairProps extends MotionBaseProps {
  left: React.ReactNode;
  right: React.ReactNode;
  /** Total separation distance for each half (px). */
  distance?: number;
  /** Separation axis: horizontal (default) or vertical. */
  axis?: 'x' | 'y';
  /** Optional slight outward tilt in degrees for mechanical spring-open feel. */
  tiltDeg?: number;
  cx?: number;
  cy?: number;
  /** If true, drives closing/merging instead of splitting apart. */
  reverse?: boolean;
}

/**
 * MOT-SPLIT-PAIR: Symmetric bilateral split or gate opening for paired domains/subunits.
 */
export const SplitPair: React.FC<SplitPairProps> = ({
  progress,
  easing = 'anticipateSnap',
  left,
  right,
  distance = 48,
  axis = 'x',
  tiltDeg = 0,
  cx = 0,
  cy = 0,
  reverse = false,
  className,
  style,
}) => {
  const raw = clamp(progress);
  const p = reverse ? 1 - raw : raw;
  const e = applyEasing(p, easing);
  const d = lerp(0, distance, e);
  const tilt = lerp(0, tiltDeg, e);

  const leftTx = axis === 'x' ? -d : 0;
  const leftTy = axis === 'y' ? -d : 0;
  const rightTx = axis === 'x' ? d : 0;
  const rightTy = axis === 'y' ? d : 0;

  const leftTransform =
    tilt !== 0
      ? `translate(${leftTx.toFixed(2)}, ${leftTy.toFixed(2)}) rotate(${(-tilt).toFixed(2)}, ${cx}, ${cy})`
      : `translate(${leftTx.toFixed(2)}, ${leftTy.toFixed(2)})`;
  const rightTransform =
    tilt !== 0
      ? `translate(${rightTx.toFixed(2)}, ${rightTy.toFixed(2)}) rotate(${tilt.toFixed(2)}, ${cx}, ${cy})`
      : `translate(${rightTx.toFixed(2)}, ${rightTy.toFixed(2)})`;

  return (
    <g className={className} style={style}>
      <g transform={leftTransform}>{left}</g>
      <g transform={rightTransform}>{right}</g>
    </g>
  );
};
