export type RibosomeVariant = '70S' | '80S';

export type RibosomeState =
  | 'assembled'
  | 'dissociated'
  | 'small-only'
  | 'large-only'
  | 'sites-visible'
  | 'highlighted';

export type RibosomeHighlightSite = 'none' | 'A' | 'P' | 'E' | 'PTC' | 'EFG' | 'exit';

export type RibosomeProps = {
  width?: number;
  height?: number;
  variant?: RibosomeVariant;
  state?: RibosomeState;
  highlightSite?: RibosomeHighlightSite;
  progress?: number;
  showLabels?: boolean;
  opacity?: number;
  /** 可选大/小亚基语义色覆盖（向后兼容 E01–E03 默认色） */
  largeColor?: string;
  smallColor?: string;
  /** 可选独立偏移与大亚基透明度（用于分步装配、阻挡回退与虚影态） */
  largeOffsetY?: number;
  smallOffsetY?: number;
  largeOpacity?: number;
  /** 可选显示 30S 左侧内嵌 16S rRNA 互补齿槽与右侧合盖透视观察窗 */
  embedded16SGroove?: boolean;
  cutawayRightPocket?: boolean;
  /** 可选 E/P/A 泊位独立语义底色与描边色（向后兼容 E01–E04 默认样式） */
  siteColors?: Partial<Record<'E' | 'P' | 'A', string>>;
  siteStrokeColors?: Partial<Record<'E' | 'P' | 'A', string>>;
};

export const RIBOSOME_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  LARGE_W_70S: 620,
  LARGE_H_70S: 340,
  SMALL_W_70S: 540,
  SMALL_H_70S: 170,
  SCALE_80S: 1.12,
  SITE_SLOT_W: 96,
  SITE_SLOT_H: 200,
  SITE_GAP: 36,
  DISSOCIATE_OFFSET_Y: 120,
  HIGHLIGHT_GLOW_OPACITY: 0.44,
} as const;
