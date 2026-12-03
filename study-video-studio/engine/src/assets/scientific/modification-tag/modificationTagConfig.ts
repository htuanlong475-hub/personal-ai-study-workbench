export type ModificationTagState = 'idle' | 'highlighted' | 'rotating' | 'unwinding' | 'separating';
export type ModificationKind = 'Ac' | 'Me' | 'P' | 'Ub';
export type ModificationPolarity = 'neutral' | 'active' | 'repress';

export type ModificationTagProps = {
  width?: number;
  height?: number;
  state?: ModificationTagState;
  progress?: number;
  draw?: number;
  spin?: number;
  color?: string;
  opacity?: number;
  kind?: ModificationKind;
  polarity?: ModificationPolarity;
};

export const MOD_TAG_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  SIZE: 168,
  STEM_LENGTH: 78,
  HIGHLIGHT_GLOW_OPACITY: 0.46,
} as const;
