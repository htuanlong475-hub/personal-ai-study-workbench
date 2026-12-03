export type SnarePairState =
  | 'separated'
  | 'tethered'
  | 'zipped'
  | 'highlighted';

export type SnarePairProps = {
  width?: number;
  height?: number;
  state?: SnarePairState;
  progress?: number;
  showLabels?: boolean;
  showMembranes?: boolean;
  color?: string;
  opacity?: number;
};

export const SNARE_PAIR_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  SEPARATED_GAP: 260,
  TETHERED_GAP: 118,
  ZIPPED_GAP: 26,
  MEMBRANE_W: 620,
  HIGHLIGHT_GLOW_OPACITY: 0.45,
} as const;
