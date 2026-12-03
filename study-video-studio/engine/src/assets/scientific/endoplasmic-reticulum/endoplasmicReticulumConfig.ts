export type EndoplasmicReticulumState =
  | 'combined'
  | 'rER-only'
  | 'sER-only'
  | 'stressed'
  | 'highlighted';

export type EndoplasmicReticulumProps = {
  width?: number;
  height?: number;
  state?: EndoplasmicReticulumState;
  progress?: number;
  showLabels?: boolean;
  showRibosomes?: boolean;
  color?: string;
  opacity?: number;
};

export const ENDOPLASMIC_RETICULUM_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  RER_CISTERNAE_COUNT: 4,
  HIGHLIGHT_GLOW_OPACITY: 0.44,
} as const;
