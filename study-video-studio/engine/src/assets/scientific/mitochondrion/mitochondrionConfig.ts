export type MitochondrionViewMode = 'iconic' | 'cutaway';

export type MitochondrionState = 'idle' | 'respiring' | 'high-potential' | 'fission';

export interface MitochondrionPort {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export interface MitochondrionSpec {
  width?: number;
  height?: number;
  viewMode?: MitochondrionViewMode;
  state?: MitochondrionState;
  progress?: number;
  idlePhase?: number;
  showLabels?: boolean;
  standalone?: boolean;
}

export interface MitochondrionProps extends MitochondrionSpec {
  className?: string;
}

export type MitochondrionPortMap = Record<
  | 'outerTop'
  | 'imsLeft'
  | 'cristaCrest1'
  | 'cristaCrest2'
  | 'cristaCrest3'
  | 'atpSynthasePort'
  | 'matrixCenter',
  MitochondrionPort
>;

export const MITOCHONDRION_DEFAULTS = {
  width: 440,
  height: 240,
  viewMode: 'cutaway' as MitochondrionViewMode,
  state: 'respiring' as MitochondrionState,
  progress: 0.6,
  idlePhase: 0,
  showLabels: false,
  standalone: false,
} as const;
