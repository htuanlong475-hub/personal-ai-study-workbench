import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { rgba } from '../../lib/color';
import { useStageTheme } from '../../stage/ThemeTokenContext';

export interface SignalBeamProps {
  d: string;
  u: number;
  color?: string;
  strokeWidth?: number;
  pulseLength?: number;
  baseOpacity?: number;
  repeat?: boolean;
}

/**
 * Hairline track + smooth traveling optical pulse along an SVG path `d`.
 * Theme-aware: subtle warm/cool soft glow on dark, crisp ink pulse on light.
 */
export const SignalBeam: React.FC<SignalBeamProps> = ({
  d,
  u,
  color,
  strokeWidth = 3,
  pulseLength = 0.18,
  baseOpacity = 0.16,
  repeat = false,
}) => {
  const theme = useStageTheme();
  const isDark = theme.mode === 'dark';
  const pulseColor = color ?? theme.accent;
  const len = clamp(pulseLength, 0.04, 0.6);

  const rawT = repeat ? ((u % 1) + 1) % 1 : clamp(u);
  const head = lerp(0, 1 + len, rawT);
  const dashOffset = len - head;
  const visible = rawT > 0.002 && rawT < 0.998;
  const cap: 'butt' | 'round' = visible ? 'round' : 'butt';

  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={theme.ink}
        strokeOpacity={clamp(baseOpacity, 0, 1)}
        strokeWidth={Math.max(1, strokeWidth * 0.55)}
        strokeLinecap="round"
      />
      {visible && (
        <>
          {isDark && (
            <path
              d={d}
              fill="none"
              stroke={rgba(pulseColor, 0.24)}
              strokeWidth={strokeWidth * 2.5}
              strokeLinecap={cap}
              pathLength={1}
              strokeDasharray={`${len} 2`}
              strokeDashoffset={dashOffset.toFixed(4)}
            />
          )}
          <path
            d={d}
            fill="none"
            stroke={pulseColor}
            strokeOpacity={isDark ? 0.96 : 0.92}
            strokeWidth={isDark ? strokeWidth : strokeWidth * 1.15}
            strokeLinecap={cap}
            pathLength={1}
            strokeDasharray={`${len} 2`}
            strokeDashoffset={dashOffset.toFixed(4)}
          />
        </>
      )}
    </g>
  );
};
