export type HistoneTailState = 'idle' | 'highlighted' | 'rotating' | 'unwinding' | 'separating';

export type HistoneTailProps = {
  width?: number;
  height?: number;
  state?: HistoneTailState;
  progress?: number;
  draw?: number;
  spin?: number;
  color?: string;
  opacity?: number;
  siteCount?: number;
  bend?: number;
};

export const HISTONE_TAIL_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  SPAN: 920,
  DEFAULT_SITE_COUNT: 4,
  STROKE_WIDTH: 14,
  SITE_RADIUS: 18,
  HIGHLIGHT_STROKE_MULT: 1.55,
  HIGHLIGHT_GLOW_MULT: 2.3,
  HIGHLIGHT_GLOW_OPACITY: 0.46,
} as const;
