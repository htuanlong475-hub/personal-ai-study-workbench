import React from 'react';
import { C, LW } from '../../theme';
import { alpha } from '../../lib/color';
import { clamp } from '../../lib/anim';
import { applyEasing } from '../curves';
import { samplePathAt, slicePathPolyline } from './bezier';
import type { MotionBaseProps } from '../types';

export interface TraceFlowProps extends MotionBaseProps {
  /** One or more SVG path `d` strings carrying signal/energy pulses. */
  paths: string[];
  color?: string;
  trackColor?: string;
  strokeWidth?: number;
  pulsesPerPath?: number;
  pulseRadius?: number;
  tailLength?: number;
  showTrack?: boolean;
}

/**
 * MOT-TRACE-FLOW: High-visibility directional signal flow along `paths: string[]`.
 * Renders subtle Bauhaus guide tracks plus crisp trailing comet pulses.
 */
export const TraceFlow: React.FC<TraceFlowProps> = ({
  progress,
  easing = 'linear',
  paths,
  color = C.teal,
  trackColor = C.ink,
  strokeWidth = LW.thin,
  pulsesPerPath = 2,
  pulseRadius = 5.5,
  tailLength = 0.14,
  showTrack = true,
  className,
  style,
}) => {
  const e = applyEasing(clamp(progress), easing);
  if (paths.length === 0) return null;

  return (
    <g className={className} style={style}>
      {paths.map((d, pIdx) => {
        const pulses: React.ReactNode[] = [];
        for (let k = 0; k < pulsesPerPath; k++) {
          const headU = (e + k / Math.max(1, pulsesPerPath)) % 1;
          const tailU = Math.max(0, headU - tailLength);
          const head = samplePathAt(d, headU);
          const tailD = slicePathPolyline(d, tailU, headU, 10);
          const edgeFade = Math.min(1, headU * 8, (1 - headU) * 8);

          pulses.push(
            <g key={`${pIdx}-${k}`} opacity={clamp(edgeFade, 0, 1)}>
              {tailD ? (
                <path
                  d={tailD}
                  fill="none"
                  stroke={alpha(color, 0.55)}
                  strokeWidth={strokeWidth * 1.6}
                  strokeLinecap="round"
                />
              ) : null}
              <circle
                cx={head.x.toFixed(2)}
                cy={head.y.toFixed(2)}
                r={pulseRadius}
                fill={color}
                stroke={C.ink}
                strokeWidth={LW.hairline}
              />
              <circle
                cx={head.x.toFixed(2)}
                cy={head.y.toFixed(2)}
                r={pulseRadius * 0.4}
                fill={C.white}
              />
            </g>
          );
        }

        return (
          <g key={pIdx}>
            {showTrack ? (
              <path
                d={d}
                fill="none"
                stroke={alpha(trackColor, 0.22)}
                strokeWidth={strokeWidth}
                strokeDasharray="6 6"
                strokeLinecap="round"
              />
            ) : null}
            {pulses}
          </g>
        );
      })}
    </g>
  );
};
