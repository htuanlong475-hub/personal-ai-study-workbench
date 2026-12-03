import React, { useId } from 'react';
import { C, LW } from '../../theme';
import { alpha } from '../../lib/color';
import { clamp, lerp } from '../../lib/anim';
import { applyEasing, pulseBell } from '../curves';
import type { MotionBaseProps, MotionDirection } from '../types';

export interface XRayPeelProps extends MotionBaseProps {
  /** Complete exterior layer peeled away by the scan frontier. */
  outer: React.ReactNode;
  /** Internal cutaway cross-section revealed underneath. */
  inner: React.ReactNode;
  /** Bounding box of the peeled structure. */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  /** Peel sweep direction. */
  direction?: MotionDirection;
  /** Glowing scan frontier color token. */
  scanColor?: string;
}

/**
 * MOT-XRAY-PEEL: Simultaneously renders `outer` and `inner` using paired
 * `React.useId()` clipPaths plus a glowing Bauhaus scan frontier to peel
 * away the outer shell and reveal internal mechanisms.
 */
export const XRayPeel: React.FC<XRayPeelProps> = ({
  progress,
  easing = 'whip',
  outer,
  inner,
  x = 0,
  y = 0,
  width = 480,
  height = 320,
  direction = 'right',
  scanColor = C.teal,
  className,
  style,
}) => {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const innerClipId = `mot-xray-inner-${safeId}`;
  const outerClipId = `mot-xray-outer-${safeId}`;
  const glowGradId = `mot-xray-glow-${safeId}`;

  const p = clamp(progress);
  const e = clamp(applyEasing(p, easing), 0, 1);
  const frontierAlpha = pulseBell(p) * 0.95 + (p > 0.02 && p < 0.98 ? 0.25 : 0);

  const isHorizontal = direction === 'right' || direction === 'left';
  const scanPos = isHorizontal
    ? direction === 'right'
      ? lerp(x, x + width, e)
      : lerp(x + width, x, e)
    : direction === 'down'
      ? lerp(y, y + height, e)
      : lerp(y + height, y, e);

  // Inner revealed rect & outer remaining rect
  let inX = x;
  let inY = y;
  let inW = width;
  let inH = height;
  let outX = x;
  let outY = y;
  let outW = width;
  let outH = height;

  if (direction === 'right') {
    inW = Math.max(0, scanPos - x);
    outX = scanPos;
    outW = Math.max(0, x + width - scanPos);
  } else if (direction === 'left') {
    inX = scanPos;
    inW = Math.max(0, x + width - scanPos);
    outW = Math.max(0, scanPos - x);
  } else if (direction === 'down') {
    inH = Math.max(0, scanPos - y);
    outY = scanPos;
    outH = Math.max(0, y + height - scanPos);
  } else {
    inY = scanPos;
    inH = Math.max(0, y + height - scanPos);
    outH = Math.max(0, scanPos - y);
  }

  const bandThick = 28;

  return (
    <g className={className} style={style}>
      <defs>
        <clipPath id={innerClipId}>
          <rect
            x={inX.toFixed(2)}
            y={inY.toFixed(2)}
            width={inW.toFixed(2)}
            height={inH.toFixed(2)}
          />
        </clipPath>
        <clipPath id={outerClipId}>
          <rect
            x={outX.toFixed(2)}
            y={outY.toFixed(2)}
            width={outW.toFixed(2)}
            height={outH.toFixed(2)}
          />
        </clipPath>
        <linearGradient
          id={glowGradId}
          x1="0%"
          y1="0%"
          x2={isHorizontal ? '100%' : '0%'}
          y2={isHorizontal ? '0%' : '100%'}
        >
          <stop offset="0%" stopColor={scanColor} stopOpacity={0} />
          <stop offset="50%" stopColor={scanColor} stopOpacity={0.42} />
          <stop offset="100%" stopColor={scanColor} stopOpacity={0} />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${outerClipId})`}>{outer}</g>
      <g clipPath={`url(#${innerClipId})`}>{inner}</g>

      {p > 0.005 && p < 0.995 ? (
        <g opacity={clamp(frontierAlpha, 0, 1)}>
          {isHorizontal ? (
            <>
              <rect
                x={(scanPos - bandThick / 2).toFixed(2)}
                y={y}
                width={bandThick}
                height={height}
                fill={`url(#${glowGradId})`}
              />
              <line
                x1={scanPos.toFixed(2)}
                y1={y}
                x2={scanPos.toFixed(2)}
                y2={y + height}
                stroke={scanColor}
                strokeWidth={LW.base}
              />
              <line
                x1={scanPos.toFixed(2)}
                y1={y}
                x2={scanPos.toFixed(2)}
                y2={y + height}
                stroke={alpha(C.white, 0.85)}
                strokeWidth={LW.hairline}
              />
              <circle cx={scanPos.toFixed(2)} cy={y} r={4} fill={scanColor} />
              <circle cx={scanPos.toFixed(2)} cy={y + height} r={4} fill={scanColor} />
            </>
          ) : (
            <>
              <rect
                x={x}
                y={(scanPos - bandThick / 2).toFixed(2)}
                width={width}
                height={bandThick}
                fill={`url(#${glowGradId})`}
              />
              <line
                x1={x}
                y1={scanPos.toFixed(2)}
                x2={x + width}
                y2={scanPos.toFixed(2)}
                stroke={scanColor}
                strokeWidth={LW.base}
              />
              <line
                x1={x}
                y1={scanPos.toFixed(2)}
                x2={x + width}
                y2={scanPos.toFixed(2)}
                stroke={alpha(C.white, 0.85)}
                strokeWidth={LW.hairline}
              />
              <circle cx={x} cy={scanPos.toFixed(2)} r={4} fill={scanColor} />
              <circle cx={x + width} cy={scanPos.toFixed(2)} r={4} fill={scanColor} />
            </>
          )}
        </g>
      ) : null}
    </g>
  );
};
