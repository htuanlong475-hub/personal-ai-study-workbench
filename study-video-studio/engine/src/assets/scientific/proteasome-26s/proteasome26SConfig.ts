export type Proteasome26SState =
  | 'idle'
  | 'recognizing'
  | 'unfolding'
  | 'cleaving'
  | 'highlighted';

export type ProteasomeHighlightPart = 'none' | '19S' | '20S' | 'active-sites';

export type Proteasome26SProps = {
  width?: number;
  height?: number;
  state?: Proteasome26SState;
  highlightPart?: ProteasomeHighlightPart;
  cutaway?: boolean;
  progress?: number;
  showLabels?: boolean;
  color?: string;
  opacity?: number;
};

export const PROTEASOME_26S_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  CORE_W: 280,
  RING_H: 72,
  RING_GAP: 8,
  CAP_W: 320,
  CAP_H: 136,
  HIGHLIGHT_GLOW_OPACITY: 0.46,
} as const;
