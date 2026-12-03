export type GolgiApparatusState =
  | 'idle'
  | 'cis-active'
  | 'medial-active'
  | 'trans-active'
  | 'tgn-sorting'
  | 'highlighted';

export type GolgiCompartment = 'CGN' | 'cis' | 'medial' | 'trans' | 'TGN';

export type GolgiApparatusProps = {
  width?: number;
  height?: number;
  state?: GolgiApparatusState;
  activeCompartment?: GolgiCompartment | 'none';
  progress?: number;
  showLabels?: boolean;
  showBuddingVesicles?: boolean;
  color?: string;
  opacity?: number;
};

export const GOLGI_APPARATUS_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  STACK_GAP_Y: 112,
  HIGHLIGHT_GLOW_OPACITY: 0.46,
} as const;
