export type TrnaMoleculeState =
  | 'aminoacyl'
  | 'peptidyl'
  | 'deacylated'
  | 'highlighted';

export type TrnaMoleculeProps = {
  width?: number;
  height?: number;
  state?: TrnaMoleculeState;
  progress?: number;
  anticodon?: string;
  aminoAcidLabel?: string;
  /** 氨基酸徽章几何形状（默认 circle；支持 hexagon / diamond） */
  aminoAcidBadge?: 'circle' | 'hexagon' | 'diamond';
  /** 可选氨基酸语义色覆盖（默认 C.yellow） */
  aminoAcidColor?: string;
  /** 可选在 peptidyl 状态下隐藏内置珠链以便外接 PolypeptideChain（BIO-PEPTIDE-001） */
  hidePeptideBeads?: boolean;
  peptideCount?: number;
  color?: string;
  opacity?: number;
};

export const TRNA_MOLECULE_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  STEM_W: 72,
  BODY_H: 250,
  WING_W: 96,
  WING_H: 64,
  AA_RADIUS: 34,
  PEPTIDE_RADIUS: 24,
  HIGHLIGHT_GLOW_OPACITY: 0.45,
} as const;
