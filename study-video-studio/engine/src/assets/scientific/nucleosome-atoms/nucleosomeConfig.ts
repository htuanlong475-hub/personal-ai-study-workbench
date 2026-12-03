export type NucleosomeState = 'idle' | 'highlighted' | 'rotating' | 'unwinding' | 'separating';
export type NucleosomeCharge = 'positive' | 'neutral';

export type NucleosomeProps = {
  width?: number;
  height?: number;
  state?: NucleosomeState;
  progress?: number;
  draw?: number;
  spin?: number;
  color?: string;
  opacity?: number;
  chargeState?: NucleosomeCharge;
  showTail?: boolean;
};

export const NUCLEOSOME_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  CORE_RADIUS: 150,
  DNA_STROKE: 14,
  HIGHLIGHT_STROKE_MULT: 1.55,
  HIGHLIGHT_GLOW_MULT: 2.3,
  HIGHLIGHT_GLOW_OPACITY: 0.46,
  ARM_LENGTH: 210,
  UNWRAP_ANGLE_DEG: 24,
} as const;
