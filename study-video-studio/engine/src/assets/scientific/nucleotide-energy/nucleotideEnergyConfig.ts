export type NucleotideKind = 'GTP' | 'ATP';

export type NucleotideEnergyState =
  | 'triphosphate'
  | 'hydrolyzing'
  | 'diphosphate-pi'
  | 'highlighted';

export type NucleotideEnergyProps = {
  width?: number;
  height?: number;
  kind?: NucleotideKind;
  state?: NucleotideEnergyState;
  progress?: number;
  opacity?: number;
};

export const NUCLEOTIDE_ENERGY_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  BASE_RADIUS: 68,
  SUGAR_RADIUS: 52,
  PHOSPHATE_RADIUS: 36,
  PHOSPHATE_GAP: 96,
  HYDROLYSIS_SHIFT_X: 118,
  HIGHLIGHT_GLOW_OPACITY: 0.45,
} as const;
