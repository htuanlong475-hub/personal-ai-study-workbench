import React from 'react';
import { clamp } from '../../lib/anim';
import { easeEI, easeEO } from '../curves';

export interface CameraCutProps {
  enterU?: number;
  exitU?: number;
  direction?: 'left' | 'right' | 'up';
  distance?: number;
  blurPx?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

/**
 * HyperFrames matched-velocity enter (`easeEO`) & exit (`easeEI`) seam wrapper.
 */
export const CameraCut: React.FC<CameraCutProps> = ({
  enterU = 1,
  exitU = 0,
  direction = 'left',
  distance = 72,
  blurPx = 6,
  children,
  style,
}) => {
  const eIn = easeEO(clamp(enterU));
  const eOut = easeEI(clamp(exitU));

  const enterOffset = (1 - eIn) * distance;
  const exitOffset = -eOut * distance;
  const signedTravel =
    direction === 'right' ? -(enterOffset + exitOffset) : enterOffset + exitOffset;

  const tx = direction === 'up' ? 0 : signedTravel;
  const ty = direction === 'up' ? signedTravel : 0;

  const opacityIn = clamp(eIn * 1.45, 0, 1);
  const opacityOut = clamp(1 - eOut * 1.25, 0, 1);
  const opacity = opacityIn * opacityOut;

  const activeBlur = (1 - eIn) * blurPx + eOut * blurPx;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`,
        opacity: Number(opacity.toFixed(4)),
        filter: activeBlur > 0.15 ? `blur(${activeBlur.toFixed(2)}px)` : undefined,
        willChange: 'transform, opacity',
        ...style,
      }}
    >
      {children}
    </div>
  );
};
