import React from 'react';
import { clamp, lerp } from '../../lib/anim';
import { easeEO } from '../curves';

export interface CameraRigProps {
  u: number;
  zoom?: number;
  focusX?: number;
  focusY?: number;
  fromZoom?: number;
  fromX?: number;
  fromY?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

/**
 * Continuous deterministic scale + pan camera rig around normalized `(focusX, focusY)` ∈ [0, 1].
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  u,
  zoom = 1,
  focusX = 0.5,
  focusY = 0.5,
  fromZoom = 1,
  fromX,
  fromY,
  children,
  style,
}) => {
  const e = easeEO(clamp(u));
  const startX = fromX ?? (fromZoom === 1 ? 0.5 : focusX);
  const startY = fromY ?? (fromZoom === 1 ? 0.5 : focusY);

  const curZoom = lerp(fromZoom, zoom, e);
  const curX = lerp(startX, focusX, e);
  const curY = lerp(startY, focusY, e);

  const txPct = (0.5 - curX) * 100;
  const tyPct = (0.5 - curY) * 100;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        ...style,
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          transformOrigin: '50% 50%',
          transform: `scale(${curZoom.toFixed(4)}) translate(${txPct.toFixed(3)}%, ${tyPct.toFixed(3)}%)`,
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
};
