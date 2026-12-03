export type TransportVesicleState =
  | 'budding'
  | 'coated'
  | 'uncoating'
  | 'docking'
  | 'highlighted';

export type VesicleCoatType = 'none' | 'COPII' | 'COPI' | 'clathrin' | 'retromer';

export type TransportVesicleProps = {
  width?: number;
  height?: number;
  state?: TransportVesicleState;
  coat?: VesicleCoatType;
  membraneLayers?: 1 | 2;
  ribosomeStudded?: boolean;
  cargoCount?: number;
  progress?: number;
  showLabels?: boolean;
  color?: string;
  opacity?: number;
};

export const TRANSPORT_VESICLE_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  OUTER_RADIUS: 185,
  INNER_LAYER_GAP: 26,
  MEMBRANE_THICKNESS: 16,
  COAT_STANDOFF: 32,
  UNCOAT_EXPANSION: 86,
  HIGHLIGHT_GLOW_OPACITY: 0.45,
} as const;
