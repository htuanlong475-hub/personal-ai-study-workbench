export type MembraneSegmentState =
  | 'flat'
  | 'curved'
  | 'invaginating'
  | 'pore-gap'
  | 'glycosylated'
  | 'highlighted';

export type MembraneSegmentProps = {
  width?: number;
  height?: number;
  state?: MembraneSegmentState;
  progress?: number;
  beadCount?: number;
  gapWidth?: number;
  showGlycocalyx?: boolean;
  showPolarityLabels?: boolean;
  cytosolColor?: string;
  lumenColor?: string;
  opacity?: number;
};

export const MEMBRANE_SEGMENT_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  SPAN_RATIO: 0.76,
  BILAYER_HALF: 48,
  HEAD_RADIUS: 20,
  DEFAULT_BEAD_COUNT: 26,
  DEFAULT_GAP_WIDTH: 220,
  CURVE_HEIGHT: 120,
  INVAGINATION_DEPTH: 220,
  HIGHLIGHT_GLOW_OPACITY: 0.44,
} as const;
