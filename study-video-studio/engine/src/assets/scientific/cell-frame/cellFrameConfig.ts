export type CellFrameState =
  | 'cytoplasm'
  | 'cytosol-only'
  | 'with-cytoskeleton'
  | 'corner-pm-zoom'
  | 'highlighted';

export type CellFrameProps = {
  width?: number;
  height?: number;
  state?: CellFrameState;
  progress?: number;
  showNucleus?: boolean;
  showOrganelleZones?: boolean;
  showCytoskeleton?: boolean;
  showLabels?: boolean;
  color?: string;
  opacity?: number;
};

export const CELL_FRAME_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  CELL_W: 1560,
  CELL_H: 820,
  CELL_RX: 220,
  NUCLEUS_R: 205,
  HIGHLIGHT_GLOW_OPACITY: 0.42,
} as const;
