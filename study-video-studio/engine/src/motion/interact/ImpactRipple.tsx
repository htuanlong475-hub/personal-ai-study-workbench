import React from 'react';
import { C, LW } from '../../theme';
import { clamp, lerp, polarDeg, prog } from '../../lib/anim';
import { applyEasing } from '../curves';
import type { MotionBaseProps } from '../types';

export interface ImpactRippleProps extends MotionBaseProps {
  /** Action center X. */
  x: number;
  /** Action center Y. */
  y: number;
  /** Max outer expansion radius (px). */
  radius?: number;
  /** Primary ring & tick color token. */
  color?: string;
  /** Secondary inner ring color token. */
  secondaryColor?: string;
  /** Number of radial Bauhaus short tick rays. */
  ticks?: number;
  /** Length of each radial tick line (px). */
  tickLength?: number;
  /** Rotation offset of tick pattern (deg). */
  angleOffset?: number;
}

/**
 * MOT-IMPACT-RIPPLE: Dual geometric shockwave rings + radial short tick fly-lines.
 * Fast expand, fast vanish — for binding snap, ATP/GTP hydrolysis, or enzymatic catalysis.
 */
export const ImpactRipple: React.FC<ImpactRippleProps> = ({
  progress,
  easing = 'snapOut',
  x,
  y,
  radius = 72,
  color = C.yellow,
  secondaryColor = C.red,
  ticks = 8,
  tickLength = 14,
  angleOffset = 22.5,
  className,
  style,
}) => {
  const p = clamp(progress);
  if (p <= 0.001 || p >= 0.999) return null;

  const outerE = applyEasing(p, easing);
  const innerE = applyEasing(prog(p, 0.08, 0.92), easing);

  const outerR = lerp(radius * 0.14, radius, outerE);
  const innerR = lerp(radius * 0.08, radius * 0.72, innerE);
  const outerOpacity = clamp(1 - Math.pow(p, 1.35), 0, 1);
  const innerOpacity = clamp((1 - Math.pow(prog(p, 0.08, 0.92), 1.4)) * 0.85, 0, 1);
  const outerStroke = Math.max(LW.hairline, lerp(LW.heavy, LW.hairline, outerE));
  const innerStroke = Math.max(LW.hairline, lerp(LW.mid, LW.hairline, innerE));

  const tickNodes: React.ReactNode[] = [];
  const tickCount = Math.max(0, Math.floor(ticks));
  for (let i = 0; i < tickCount; i++) {
    const deg = angleOffset + (360 * i) / tickCount;
    const rStart = lerp(radius * 0.25, radius * 0.92, outerE);
    const rEnd = rStart + tickLength * (1 - outerE * 0.65);
    const [x1, y1] = polarDeg(x, y, rStart, deg);
    const [x2, y2] = polarDeg(x, y, rEnd, deg);
    tickNodes.push(
      <line
        key={i}
        x1={x1.toFixed(2)}
        y1={y1.toFixed(2)}
        x2={x2.toFixed(2)}
        y2={y2.toFixed(2)}
        stroke={i % 2 === 0 ? color : secondaryColor}
        strokeWidth={LW.thin}
        strokeLinecap="round"
        opacity={outerOpacity}
      />
    );
  }

  return (
    <g className={className} style={style}>
      <circle
        cx={x}
        cy={y}
        r={outerR.toFixed(2)}
        fill="none"
        stroke={color}
        strokeWidth={outerStroke.toFixed(2)}
        opacity={outerOpacity}
      />
      {innerE > 0.01 ? (
        <circle
          cx={x}
          cy={y}
          r={innerR.toFixed(2)}
          fill="none"
          stroke={secondaryColor}
          strokeWidth={innerStroke.toFixed(2)}
          strokeDasharray="8 6"
          opacity={innerOpacity}
        />
      ) : null}
      {tickNodes}
    </g>
  );
};
