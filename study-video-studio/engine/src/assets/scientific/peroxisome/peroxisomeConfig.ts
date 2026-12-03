export type PeroxisomeState =
  | 'intact'
  | 'cutaway'
  | 'coupling-active'
  | 'highlighted';

export type PeroxisomeProps = {
  width?: number;
  height?: number;
  state?: PeroxisomeState;
  progress?: number;
  showLabels?: boolean;
  color?: string;
  opacity?: number;
};

export const PEROXISOME_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  RADIUS: 250,
  CORE_RADIUS: 102,
  HIGHLIGHT_GLOW_OPACITY: 0.45,
} as const;
