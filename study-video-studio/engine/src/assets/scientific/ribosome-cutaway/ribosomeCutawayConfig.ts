export type RibosomeCutawayVariant = '80S' | '70S';

export type RibosomeCutawayViewMode = 'iconic' | 'cutaway';

export type RibosomeCutawayState =
  | 'assembled'
  | 'ratcheting'
  | 'dissociated'
  | 'docked';

export type RibosomeCutawayPortKey =
  | 'mrnaEntry'
  | 'mrnaExit'
  | 'siteA'
  | 'siteP'
  | 'siteE'
  | 'ptc'
  | 'exitTunnelTip'
  | 'srpDock';

export interface RibosomeCutawayPort {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export type RibosomeCutawayPortMap = Record<
  RibosomeCutawayPortKey,
  RibosomeCutawayPort
>;

export interface RibosomeCutawaySpec {
  width?: number;
  height?: number;
  variant?: RibosomeCutawayVariant;
  viewMode?: RibosomeCutawayViewMode;
  state?: RibosomeCutawayState;
  progress?: number;
  idlePhase?: number;
  showLabels?: boolean;
  standalone?: boolean;
}

export interface RibosomeCutawayProps extends RibosomeCutawaySpec {
  className?: string;
}

export const RIBOSOME_CUTAWAY_DEFAULTS = {
  width: 380,
  height: 320,
  variant: '80S' as RibosomeCutawayVariant,
  viewMode: 'cutaway' as RibosomeCutawayViewMode,
  state: 'assembled' as RibosomeCutawayState,
  progress: 0.5,
  idlePhase: 0,
  showLabels: false,
  standalone: false,
} as const;
