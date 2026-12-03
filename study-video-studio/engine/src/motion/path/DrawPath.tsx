import React from 'react';
import { C, LW } from '../../theme';
import { clamp, prog } from '../../lib/anim';
import { applyEasing } from '../curves';
import { samplePathAt } from './bezier';
import type { MotionBaseProps } from '../types';

export interface DrawPathProps extends MotionBaseProps {
  /** One or more SVG path `d` strings to draw progressively. */
  paths: string[];
  stroke?: string;
  strokeWidth?: number;
  strokeLinecap?: 'butt' | 'round' | 'square';
  strokeLinejoin?: 'miter' | 'round' | 'bevel';
  fill?: string;
  /** Overlap stagger ratio across multiple paths (0..0.7). */
  stagger?: number;
  opacity?: number;
  /** Optional traveling ink/spark tip highlight while drawing. */
  tipGlint?: boolean;
}

/**
 * MOT-DRAW-PATH: Progressive vector stroke drawing for `paths: string[]`
 * using normalized SVG `pathLength={1}` (100% deterministic, zero DOM measurement).
 */
export const DrawPath: React.FC<DrawPathProps> = ({
  progress,
  easing = 'snapOut',
  paths,
  stroke = C.ink,
  strokeWidth = LW.base,
  strokeLinecap = 'round',
  strokeLinejoin = 'round',
  fill = 'none',
  stagger = 0.14,
  opacity = 1,
  tipGlint = false,
  className,
  style,
}) => {
  const p = clamp(progress);
  const count = paths.length;
  if (count === 0) return null;

  const span = count === 1 ? 1 : clamp(1 - stagger * (count - 1), 0.25, 1);
  const step = count === 1 ? 0 : (1 - span) / (count - 1);

  return (
    <g opacity={opacity} className={className} style={style}>
      {paths.map((d, idx) => {
        const local = applyEasing(prog(p, idx * step, idx * step + span), easing);
        const drawn = clamp(local, 0, 1);
        const hidden = drawn <= 0.002;
        const dashOffset = 1 - drawn;
        const tip = tipGlint && drawn > 0.01 && drawn < 0.99 ? samplePathAt(d, drawn) : null;

        return (
          <g key={idx}>
            <path
              d={d}
              fill={fill}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap={hidden ? 'butt' : strokeLinecap}
              strokeLinejoin={strokeLinejoin}
              pathLength={1}
              strokeDasharray="1 1.02"
              strokeDashoffset={dashOffset.toFixed(4)}
              opacity={hidden ? 0 : 1}
            />
            {tip ? (
              <circle
                cx={tip.x.toFixed(2)}
                cy={tip.y.toFixed(2)}
                r={Math.max(2.5, strokeWidth * 0.95)}
                fill={stroke}
                opacity={clamp(Math.sin(Math.PI * drawn) * 1.4, 0, 1)}
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
};
