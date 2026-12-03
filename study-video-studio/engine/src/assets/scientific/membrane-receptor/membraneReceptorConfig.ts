export type MembraneReceptorVariant =
  | 'srp-r'
  | 'kdel-r'
  | 'm6p-r'
  | 'endocytic'
  | 'sensor';

export type MembraneReceptorState =
  | 'empty'
  | 'bound'
  | 'dimerized'
  | 'cleaved'
  | 'highlighted';

export type MembraneReceptorProps = {
  width?: number;
  height?: number;
  variant?: MembraneReceptorVariant;
  state?: MembraneReceptorState;
  progress?: number;
  showLabels?: boolean;
  showMembraneBar?: boolean;
  ligandLabel?: string;
  color?: string;
  opacity?: number;
};

export const MEMBRANE_RECEPTOR_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  MEMBRANE_SPAN: 860,
  BILAYER_HALF: 42,
  DIMER_START_OFFSET: 185,
  DIMER_LOCK_OFFSET: 66,
  CLEAVE_LIFT_Y: 112,
  HIGHLIGHT_GLOW_OPACITY: 0.45,
} as const;
