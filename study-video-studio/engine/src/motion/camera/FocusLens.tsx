import React, { useId } from 'react';
import { C, LW, STAGE } from '../../theme';
import { alpha } from '../../lib/color';
import { clamp, lerp, polarDeg } from '../../lib/anim';
import { applyEasing } from '../curves';
import type { MotionBaseProps } from '../types';

export interface FocusLensProps extends MotionBaseProps {
  /** Focal center X. */
  x: number;
  /** Focal center Y. */
  y: number;
  /** Focal aperture radius (px). */
  r?: number;
  /** Soft peripheral vignette opacity (0..0.85, default 0.48). */
  dimOpacity?: number;
  /** Reticle accent color token. */
  ringColor?: string;
  /** Optional local magnification factor inside lens (`1` = no zoom, e.g. `1.15`). */
  zoom?: number;
  /** Stage bounds for peripheral dim mask. */
  stageWidth?: number;
  stageHeight?: number;
  /** Optional content to magnify inside the focal aperture when `zoom > 1`. */
  children?: React.ReactNode;
}

/**
 * MOT-FOCUS-LENS: Rapid peripheral soft vignette + precision Bauhaus 4-quadrant
 * graduated locking reticle snapping onto `(x, y, r)` via `easeSnapOut`.
 */
export const FocusLens: React.FC<FocusLensProps> = ({
  progress,
  easing = 'snapOut',
  x,
  y,
  r = 120,
  dimOpacity = 0.48,
  ringColor = C.yellow,
  zoom = 1,
  stageWidth = STAGE.width,
  stageHeight = STAGE.height,
  className,
  style,
  children,
}) => {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const maskId = `mot-focus-mask-${safeId}`;
  const clipId = `mot-focus-clip-${safeId}`;

  const p = clamp(progress);
  if (p <= 0.001) return null;

  const e = applyEasing(p, easing);
  const currentR = lerp(r * 1.48, r, e);
  const curDim = lerp(0, clamp(dimOpacity, 0, 0.85), e);
  const curZoom = lerp(1, Math.max(1, zoom), e);
  const reticleRot = lerp(-24, 0, e);

  // 4 cardinal Bauhaus crosshair ticks
  const cardinalAngles = [0, 90, 180, 270];
  const minorAngles = [45, 135, 225, 315];

  return (
    <g className={className} style={style}>
      <defs>
        <mask id={maskId}>
          <rect x={0} y={0} width={stageWidth} height={stageHeight} fill={C.white} />
          <circle cx={x} cy={y} r={Math.max(4, currentR).toFixed(2)} fill={C.ink} />
        </mask>
        {children ? (
          <clipPath id={clipId}>
            <circle cx={x} cy={y} r={Math.max(4, currentR).toFixed(2)} />
          </clipPath>
        ) : null}
      </defs>

      {/* Optional locally magnified lens interior */}
      {children ? (
        <g clipPath={`url(#${clipId})`}>
          <g
            transform={`translate(${x}, ${y}) scale(${curZoom.toFixed(4)}) translate(${-x}, ${-y})`}
          >
            {children}
          </g>
        </g>
      ) : null}

      {/* Peripheral soft vignette */}
      <rect
        x={0}
        y={0}
        width={stageWidth}
        height={stageHeight}
        fill={alpha(C.ink, curDim)}
        mask={`url(#${maskId})`}
      />

      {/* Precision Bauhaus 4-direction locking reticle */}
      <g
        transform={`rotate(${reticleRot.toFixed(2)}, ${x}, ${y})`}
        opacity={clamp(p * 3.2, 0, 1)}
      >
        {/* Outer thin calibration ring */}
        <circle
          cx={x}
          cy={y}
          r={(currentR + 10).toFixed(2)}
          fill="none"
          stroke={alpha(ringColor, 0.55)}
          strokeWidth={LW.hairline}
          strokeDasharray="14 8"
        />
        {/* Primary aperture lock ring */}
        <circle
          cx={x}
          cy={y}
          r={currentR.toFixed(2)}
          fill="none"
          stroke={ringColor}
          strokeWidth={LW.base}
        />
        {/* Cardinal major ticks */}
        {cardinalAngles.map((deg) => {
          const [x1, y1] = polarDeg(x, y, currentR - 10, deg);
          const [x2, y2] = polarDeg(x, y, currentR + 18, deg);
          return (
            <line
              key={`maj-${deg}`}
              x1={x1.toFixed(2)}
              y1={y1.toFixed(2)}
              x2={x2.toFixed(2)}
              y2={y2.toFixed(2)}
              stroke={ringColor}
              strokeWidth={LW.mid}
              strokeLinecap="square"
            />
          );
        })}
        {/* Diagonal minor calibration ticks */}
        {minorAngles.map((deg) => {
          const [x1, y1] = polarDeg(x, y, currentR + 2, deg);
          const [x2, y2] = polarDeg(x, y, currentR + 11, deg);
          return (
            <line
              key={`min-${deg}`}
              x1={x1.toFixed(2)}
              y1={y1.toFixed(2)}
              x2={x2.toFixed(2)}
              y2={y2.toFixed(2)}
              stroke={C.white}
              strokeWidth={LW.thin}
              strokeLinecap="round"
            />
          );
        })}
      </g>
    </g>
  );
};
