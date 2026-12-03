export type ErContinuumViewMode = 'iconic' | 'cutaway';

export type ErContinuumState =
  | 'combined'
  | 'rer-active'
  | 'ser-active'
  | 'budding'
  | 'stressed';

export interface ErContinuumPort {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export interface ErContinuumSpec {
  width?: number;
  height?: number;
  viewMode?: ErContinuumViewMode;
  state?: ErContinuumState;
  progress?: number;
  idlePhase?: number;
  showLabels?: boolean;
  standalone?: boolean;
}

export interface ErContinuumProps extends ErContinuumSpec {
  className?: string;
}

export type ErContinuumPortMap = Record<
  | 'nuclearJunction'
  | 'rerDock1'
  | 'rerDock2'
  | 'rerDock3'
  | 'rerLumenCenter'
  | 'serTubuleTip'
  | 'vesicleBudPort',
  ErContinuumPort
>;

export const ER_CONTINUUM_DEFAULTS = {
  width: 480,
  height: 280,
  viewMode: 'cutaway' as ErContinuumViewMode,
  state: 'combined' as ErContinuumState,
  progress: 0.65,
  idlePhase: 0,
  showLabels: false,
  standalone: false,
} as const;
