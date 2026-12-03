import React from 'react';
import { clamp, prog } from '../../lib/anim';
import { applyEasing } from '../curves';
import type { MotionBaseProps, MotionEasing } from '../types';

export type StaggerOrigin = 'start' | 'center' | 'edges';

export interface StaggerGroupProps extends MotionBaseProps {
  /** Number of items when using render-prop mode. */
  count?: number;
  /** Fraction of total progress allocated to stagger offset (0..0.8). */
  stagger?: number;
  /** Reverse order stagger (applies when `from === 'start'`). */
  reverse?: boolean;
  /** Stagger origin: `'start'` (default), `'center'`, or `'edges'`. */
  from?: StaggerOrigin;
  /** Either React elements (receiving injected `progress`) or a render function. */
  children:
    | React.ReactNode
    | ((localProgress: number, index: number, total: number) => React.ReactNode);
}

function computeStaggerItemProgress(
  p: number,
  index: number,
  total: number,
  stagger: number,
  reverse: boolean,
  from: StaggerOrigin,
  easing: MotionEasing,
): number {
  if (total <= 1) return applyEasing(p, easing);
  const span = clamp(1 - stagger, 0.2, 1);

  let rank: number;
  let maxRank: number;
  if (from === 'center' || from === 'edges') {
    const mid = (total - 1) / 2;
    const dist = Math.abs(index - mid);
    maxRank = Math.max(0.5, mid);
    rank = from === 'center' ? dist : maxRank - dist;
  } else {
    rank = reverse ? total - 1 - index : index;
    maxRank = total - 1;
  }

  const start = (rank / maxRank) * (1 - span);
  return applyEasing(prog(p, start, start + span), easing);
}

/**
 * MOT-STAGGER-GROUP: Deterministic staggered choreography across sibling elements.
 * Supports both JSX children injection and render-prop `(localProgress, index) => ReactNode`.
 */
export const StaggerGroup: React.FC<StaggerGroupProps> = ({
  progress,
  easing = 'snapOut',
  count,
  stagger = 0.42,
  reverse = false,
  from = 'start',
  className,
  style,
  children,
}) => {
  const p = clamp(progress);

  if (typeof children === 'function') {
    const total = Math.max(1, count ?? 1);
    const nodes: React.ReactNode[] = [];
    for (let i = 0; i < total; i++) {
      const local = computeStaggerItemProgress(p, i, total, stagger, reverse, from, easing);
      nodes.push(<React.Fragment key={i}>{children(local, i, total)}</React.Fragment>);
    }
    return (
      <g className={className} style={style}>
        {nodes}
      </g>
    );
  }

  const items = React.Children.toArray(children);
  const total = items.length;
  if (total === 0) return null;

  return (
    <g className={className} style={style}>
      {items.map((child, i) => {
        const local = computeStaggerItemProgress(p, i, total, stagger, reverse, from, easing);
        if (React.isValidElement<{ progress?: number }>(child)) {
          return React.cloneElement(child, { progress: local });
        }
        return child;
      })}
    </g>
  );
};
