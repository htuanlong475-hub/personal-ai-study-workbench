export type DnaSegmentState = 'idle' | 'highlighted' | 'rotating' | 'unwinding' | 'separating';
export type DnaSiteKind = 'none' | 'UAS' | 'URS1' | 'ARS' | 'CEN';

export type DnaSegmentProps = {
  width?: number;
  height?: number;
  state?: DnaSegmentState;
  progress?: number;
  draw?: number;
  spin?: number;
  color?: string;
  opacity?: number;
  siteKind?: DnaSiteKind;
};

export const DNA_SEGMENT_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  SPAN: 1180,
  DUPLEX_GAP: 26,
  STROKE_WIDTH: 12,
  SEPARATE_SHIFT: 120,
  BUBBLE_AMP: 76,
  HIGHLIGHT_GLOW_OPACITY: 0.46,
} as const;
