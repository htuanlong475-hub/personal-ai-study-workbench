export type GolgiCisternaeViewMode = 'iconic' | 'cutaway';

export type GolgiCisternaeState = 'idle' | 'cis-to-trans-wave' | 'tgn-sorting';

export interface GolgiCisternaePort {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export interface GolgiCisternaeSpec {
  width?: number;
  height?: number;
  viewMode?: GolgiCisternaeViewMode;
  state?: GolgiCisternaeState;
  progress?: number;
  idlePhase?: number;
  showLabels?: boolean;
  standalone?: boolean;
}

export interface GolgiCisternaeProps extends GolgiCisternaeSpec {
  className?: string;
}

export type GolgiCisternaePortMap = Record<
  'cisEntry' | 'medialCore' | 'transCore' | 'tgnBudLeft' | 'tgnBudRight',
  GolgiCisternaePort
>;

export const GOLGI_CISTERNAE_DEFAULTS = {
  width: 420,
  height: 280,
  viewMode: 'cutaway' as GolgiCisternaeViewMode,
  state: 'cis-to-trans-wave' as GolgiCisternaeState,
  progress: 0.55,
  idlePhase: 0,
  showLabels: false,
  standalone: false,
} as const;
