import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { applyEasing } from '../curves';
import type { MotionBaseProps } from '../types';

export interface FadeInProps extends MotionBaseProps {
  from?: number;
  to?: number;
  children?: React.ReactNode;
}

/**
 * MOT-FADE-IN: Crisp opacity transition (backwards-compatible with V1).
 */
export const FadeIn: React.FC<FadeInProps> = ({
  progress,
  easing = 'snapOut',
  from = 0,
  to = 1,
  className,
  style,
  children,
}) => {
  const e = applyEasing(clamp(progress), easing);
  const opacity = clamp(lerp(from, to, e), 0, 1);

  return (
    <g opacity={opacity} className={className} style={style}>
      {children}
    </g>
  );
};
