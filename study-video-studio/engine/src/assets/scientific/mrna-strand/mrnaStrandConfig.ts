export type MrnaStrandState =
  | 'idle'
  | 'codon-highlighted'
  | 'sd-highlighted'
  | 'stop-highlighted'
  | 'highlighted';

export type MrnaSlotKindFilter = 'sd' | 'start' | 'stop';

export type MrnaStrandProps = {
  width?: number;
  height?: number;
  state?: MrnaStrandState;
  progress?: number;
  codons?: string[];
  highlightedIndex?: number;
  showDirection?: boolean;
  color?: string;
  opacity?: number;
  /** 可选 SD 与起始密码子语义色覆盖（向后兼容默认紫色/青绿色） */
  sdColor?: string;
  startColor?: string;
  /** 可选多槽位同时高亮（如 ['sd', 'start']） */
  highlightedSlots?: MrnaSlotKindFilter[];
  /** 可选是否显示 3 nt 碱基齿与密码子格栅卡片（默认 true；false 时呈光滑无刻度丝带） */
  showCodonGrid?: boolean;
};

export const MRNA_STRAND_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  DEFAULT_CODONS: ['SD', 'AUG', 'GCA', 'UUC', 'GGA', 'UAA'] as const,
  CODON_W: 168,
  CODON_GAP: 24,
  BASE_TOOTH_H: 48,
  CARD_H: 64,
  BACKBONE_Y_OFFSET: 18,
  HIGHLIGHT_GLOW_OPACITY: 0.45,
} as const;

export const STOP_CODONS = new Set(['UAA', 'UAG', 'UGA']);
