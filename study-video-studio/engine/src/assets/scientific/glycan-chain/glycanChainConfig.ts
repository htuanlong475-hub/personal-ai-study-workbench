export type GlycanChainState =
  | 'precursor-n'
  | 'trimmed-n'
  | 'complex-n'
  | 'm6p-masked'
  | 'm6p-exposed'
  | 'short-o'
  | 'cleaved'
  | 'highlighted';

export type MonosaccharideKind =
  | 'GlcNAc'
  | 'Man'
  | 'Gal'
  | 'Sialic'
  | 'Fuc'
  | 'GalNAc'
  | 'Glc'
  | 'P';

export type GlycanChainProps = {
  width?: number;
  height?: number;
  state?: GlycanChainState;
  progress?: number;
  showLegend?: boolean;
  showLinkageAnchor?: boolean;
  opacity?: number;
};

export const GLYCAN_CHAIN_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  SUGAR_R: 25,
  STEP_Y: 84,
  HIGHLIGHT_GLOW_OPACITY: 0.45,
} as const;
