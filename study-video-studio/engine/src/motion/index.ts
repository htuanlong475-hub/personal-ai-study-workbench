/**
 * V11 Motion V2+ — Unified Public Export Barrel
 *
 * 100% backwards-compatible with V1/V2
 * + HyperFrames mirrored exponential curves (`easeEO` / `easeEI`), `springSmooth`, `useNormalizedGsap`
 * + Universal typography, hand-drawn annotation, camera rig/cut, path morph & optical signal primitives
 */

// Core types
export type {
  MotionEasing,
  EasingFn,
  Point2D,
  MotionDirection,
  MotionCategory,
  MotionBaseProps,
  CascadeStepTuple,
  CascadeSchema,
  CascadeResult,
  MotionCatalogEntry,
} from './types';

// Fast-paced curves, HyperFrames seams & single-shot cascade choreographer
export {
  easeEO,
  easeEI,
  springSmooth,
  useNormalizedGsap,
  easeSnapOut,
  easeMechLock,
  easeWhip,
  easeAnticipateSnap,
  pulseBell,
  resolveEasing,
  applyEasing,
  cascade,
} from './curves';

// Pure deterministic SVG path sampler
export { flattenSvgPath, samplePathAt, slicePathPolyline } from './path/bezier';
export type { PathSample } from './path/bezier';

// 11 Classic Backwards-Compatible Components
export { FadeIn } from './entrance/FadeIn';
export type { FadeInProps } from './entrance/FadeIn';

export { SlideIn } from './entrance/SlideIn';
export type { SlideInProps } from './entrance/SlideIn';

export { ScaleIn } from './entrance/ScaleIn';
export type { ScaleInProps } from './entrance/ScaleIn';

export { MaskReveal } from './reveal/MaskReveal';
export type { MaskRevealProps } from './reveal/MaskReveal';

export { ExpandReveal } from './reveal/ExpandReveal';
export type { ExpandRevealProps } from './reveal/ExpandReveal';

export { SnapInsert } from './transform/SnapInsert';
export type { SnapInsertProps } from './transform/SnapInsert';

export { Spin } from './transform/Spin';
export type { SpinProps } from './transform/Spin';

export { DrawPath } from './path/DrawPath';
export type { DrawPathProps } from './path/DrawPath';

export { TraceFlow } from './path/TraceFlow';
export type { TraceFlowProps } from './path/TraceFlow';

export { StaggerGroup } from './choreography/StaggerGroup';
export type { StaggerGroupProps, StaggerOrigin } from './choreography/StaggerGroup';

export { SplitPair } from './choreography/SplitPair';
export type { SplitPairProps } from './choreography/SplitPair';

// 10 High-Impact Scientific & Verb Primitives
export { FollowPath } from './path/FollowPath';
export type { FollowPathProps } from './path/FollowPath';

export { DockLock } from './interact/DockLock';
export type { DockLockProps } from './interact/DockLock';

export { ImpactRipple } from './interact/ImpactRipple';
export type { ImpactRippleProps } from './interact/ImpactRipple';

export { TetherBeam } from './interact/TetherBeam';
export type { TetherBeamProps } from './interact/TetherBeam';

export { ParticleStream } from './field/ParticleStream';
export type { ParticleStreamProps } from './field/ParticleStream';

export { SlashCleave } from './interact/SlashCleave';
export type { SlashCleaveProps } from './interact/SlashCleave';

export { DuplicateSplit } from './interact/DuplicateSplit';
export type { DuplicateSplitProps } from './interact/DuplicateSplit';

export { TransferArc } from './interact/TransferArc';
export type { TransferArcProps } from './interact/TransferArc';

export { XRayPeel } from './camera/XRayPeel';
export type { XRayPeelProps } from './camera/XRayPeel';

export { FocusLens } from './camera/FocusLens';
export type { FocusLensProps } from './camera/FocusLens';

// Universal Editorial & Camera Primitives
export { SplitMaskText } from './text/SplitMaskText';
export type { SplitMaskTextProps } from './text/SplitMaskText';

export { NumberTicker } from './text/NumberTicker';
export type { NumberTickerProps } from './text/NumberTicker';

export { RoughAnnotation } from './annot/RoughAnnotation';
export type { RoughAnnotationProps } from './annot/RoughAnnotation';

export { CameraRig } from './camera/CameraRig';
export type { CameraRigProps } from './camera/CameraRig';

export { CameraCut } from './camera/CameraCut';
export type { CameraCutProps } from './camera/CameraCut';

export { MorphPath } from './path/MorphPath';
export type { MorphPathProps } from './path/MorphPath';

export { SignalBeam } from './path/SignalBeam';
export type { SignalBeamProps } from './path/SignalBeam';
