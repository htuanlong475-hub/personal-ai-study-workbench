/**
 * V11 Motion V2 — Core Type Definitions
 */

import type React from 'react';

export type MotionEasing =
  | 'linear'
  | 'easeInQuad'
  | 'easeOutQuad'
  | 'easeInOutQuad'
  | 'smoothstep'
  | 'snapOut'
  | 'mechLock'
  | 'whip'
  | 'anticipateSnap'
  | 'pulseBell'
  | 'easeEO'
  | 'easeEI'
  | 'springSmooth';

export type EasingFn = (t: number) => number;

export type Point2D = readonly [number, number];

export type MotionDirection = 'left' | 'right' | 'up' | 'down';

export type MotionCategory =
  | 'entrance'
  | 'reveal'
  | 'transform'
  | 'path'
  | 'choreography'
  | 'interact'
  | 'field'
  | 'camera'
  | 'text'
  | 'annot';

export interface MotionBaseProps {
  /** Normalized animation progress in [0, 1]. */
  progress: number;
  /** Easing curve identifier. */
  easing?: MotionEasing;
  /** Optional SVG class name. */
  className?: string;
  /** Optional inline style overrides. */
  style?: React.CSSProperties;
}

export type CascadeStepTuple =
  | readonly [start: number, end: number]
  | readonly [start: number, end: number, easing: MotionEasing];

export type CascadeSchema = Record<string, CascadeStepTuple>;

export type CascadeResult<T extends CascadeSchema> = {
  [K in keyof T]: number;
};

export interface MotionCatalogEntry {
  id: string;
  component: string;
  category: MotionCategory;
  pack?: string;
  recommendedBeats: [number, number];
  defaultEasing: MotionEasing;
  canWrapChildren: boolean;
  useWhen: string;
  notFor: string;
}
