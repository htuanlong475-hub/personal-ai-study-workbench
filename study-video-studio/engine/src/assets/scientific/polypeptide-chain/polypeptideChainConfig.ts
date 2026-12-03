export type PolypeptideChainState =
  | 'growing'
  | 'transferring'
  | 'released'
  | 'highlighted'
  | 'cleaved';

export type PolypeptideOrientation = 'vertical' | 'horizontal';

export type PolypeptideConformation = 'linear' | 'misfolded';

export type ResidueShape = 'circle' | 'triangle' | 'square' | 'diamond';

export type ResiduePatternItem = {
  shape: ResidueShape;
  color: string;
};

export type PolypeptideSegmentRange = {
  from: number;
  to: number;
  color: string;
  label?: string;
  kind?: 'signal' | 'n-end' | 'domain' | 'pro';
};

export type ResidueAttachmentSite = {
  index: number;
  residue: 'Asn' | 'Ser' | 'Thr';
  occupied?: boolean;
  color?: string;
};

export type PolypeptideChainProps = {
  width?: number;
  height?: number;
  state?: PolypeptideChainState;
  progress?: number;
  length?: number;
  hasFMet?: boolean;
  showTermini?: boolean;
  orientation?: PolypeptideOrientation;
  opacity?: number;
  /** v02 扩展：可选自定义包豪斯几何序列（默认 undefined 保持 E01–E04 圆形珠串） */
  sequencePattern?: ResiduePatternItem[];
  /** v02 扩展：可选逐残基错峰显现进度 (0–1) */
  staggerReveal?: number;
  /** v02 扩展：可选高亮指定索引的新形成肽键（index 与 index+1 之间，使用 C.red 焊环） */
  highlightBondIndex?: number;
  /** v03 扩展：分段着色与标注（N 端信号肽 / N 端首位残基 / B-C-A 胰岛素分段） */
  segmentRanges?: PolypeptideSegmentRange[];
  /** v03 扩展：蛋白水解切除键位索引（切断 cleaveAtIndex 与 cleaveAtIndex+1 之间） */
  cleaveAtIndex?: number;
  /** v03 扩展：线性伸展 vs 错折叠塌缩构象 */
  conformation?: PolypeptideConformation;
  /** v03 扩展：糖链等共价修饰残基挂接桩（Asn / Ser / Thr） */
  attachmentSites?: ResidueAttachmentSite[];
};

export const POLYPEPTIDE_CHAIN_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  MIN_LENGTH: 1,
  MAX_LENGTH: 12,
  BEAD_RADIUS: 30,
  BEAD_STEP: 78,
  WAVE_AMPLITUDE: 34,
  HIGHLIGHT_GLOW_OPACITY: 0.45,
} as const;
