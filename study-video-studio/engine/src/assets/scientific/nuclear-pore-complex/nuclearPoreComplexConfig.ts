export type NuclearPoreComplexViewMode = 'iconic' | 'cutaway';

export type NuclearPoreComplexState = 'selective-closed' | 'dilated-open' | 'transporting';

export type NuclearPoreComplexPortKey =
  | 'cytoFibrilTip'
  | 'centralChannel'
  | 'nuclearBasketTip'
  | 'outerMembraneLeft'
  | 'outerMembraneRight';

export interface NuclearPoreComplexPort {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export type NuclearPoreComplexPortMap = Record<NuclearPoreComplexPortKey, NuclearPoreComplexPort>;

export interface NuclearPoreComplexSpec {
  width?: number;
  height?: number;
  viewMode?: NuclearPoreComplexViewMode;
  state?: NuclearPoreComplexState;
  progress?: number;
  idlePhase?: number;
  showLabels?: boolean;
  standalone?: boolean;
}

export interface NuclearPoreComplexProps extends NuclearPoreComplexSpec {
  className?: string;
}

export const NUCLEAR_PORE_COMPLEX_DEFAULTS = {
  width: 420,
  height: 320,
  viewMode: 'cutaway' as NuclearPoreComplexViewMode,
  state: 'selective-closed' as NuclearPoreComplexState,
  progress: 0.5,
  idlePhase: 0,
  showLabels: false,
  standalone: false,
} as const;
