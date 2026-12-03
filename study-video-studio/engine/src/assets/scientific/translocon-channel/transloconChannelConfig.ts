export type TransloconChannelState =
  | 'closed'
  | 'open'
  | 'retro-translocating'
  | 'highlighted';

export type TransloconChannelProps = {
  width?: number;
  height?: number;
  state?: TransloconChannelState;
  progress?: number;
  showLabels?: boolean;
  showMembraneCollar?: boolean;
  color?: string;
  opacity?: number;
};

export const TRANSLOCON_CHANNEL_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  WALL_W: 112,
  WALL_H: 290,
  CLOSED_PORE_HALF: 14,
  OPEN_PORE_HALF: 66,
  COLLAR_SPAN: 360,
  BILAYER_HALF: 52,
  HIGHLIGHT_GLOW_OPACITY: 0.45,
} as const;
