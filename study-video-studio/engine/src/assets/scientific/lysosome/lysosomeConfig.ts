export type LysosomeState =
  | 'primary'
  | 'secondary-hetero'
  | 'secondary-auto'
  | 'residual'
  | 'invaginating'
  | 'highlighted';

export type LysosomeProps = {
  width?: number;
  height?: number;
  state?: LysosomeState;
  cutaway?: boolean;
  progress?: number;
  showLabels?: boolean;
  color?: string;
  opacity?: number;
};

export const LYSOSOME_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  RADIUS: 255,
  GLYCO_TOOTH_COUNT: 24,
  PROTON_PUMP_ANGLES: [-135, -45, 45, 135] as const,
  HIGHLIGHT_GLOW_OPACITY: 0.45,
} as const;
