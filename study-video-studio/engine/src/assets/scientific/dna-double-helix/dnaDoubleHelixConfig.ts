export type DnaDoubleHelixState =
  | 'idle'
  | 'highlighted'
  | 'rotating'
  | 'unwinding'
  | 'separating';

export type DnaHighlightTarget =
  | 'all'
  | 'backbone'
  | 'basePairs'
  | 'majorGroove';

export type DnaDoubleHelixProps = {
  width?: number;
  height?: number;
  state?: DnaDoubleHelixState;
  progress?: number; // 0–1
  draw?: number; // 0–1
  spin?: number; // 圈数
  color?: string;
  opacity?: number;
  // 对象特有参数（与 states.json props 保持一致）
  turns?: number;
  pairsPerTurn?: number;
  showTermini?: boolean;
  highlightTarget?: DnaHighlightTarget;
};

/**
 * 几何与视觉基准常量（preview.html 必须同名同值）
 * 坐标系遵循 V11 1920x1080 / 120px 主网格与安全边距规范
 */
export const DNA_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,

  AXIS_SPAN_RATIO: 0.68,
  HELIX_RADIUS_RATIO: 0.14,
  DEFAULT_TURNS: 2.5,
  DEFAULT_PAIRS_PER_TURN: 10,

  MINOR_GROOVE_DEG: 140,
  SAMPLES_PER_TURN: 48,

  BASE_STROKE_WIDTH: 12,
  RUNG_STROKE_WIDTH: 6,
  OUTLINE_PADDING: 3,
  HIGHLIGHT_STROKE_MULTIPLIER: 1.6,
  HIGHLIGHT_GLOW_MULTIPLIER: 2.4,
  HIGHLIGHT_GLOW_OPACITY: 0.48,
  TERMINUS_RADIUS_MULTIPLIER: 1.0,

  UNWIND_MAX_REACH: 0.72,
  UNWIND_SPREAD_RATIO: 0.14,
  UNWIND_RESIDUAL_WAVE_RATIO: 0.18,
  SEPARATE_SHIFT_RATIO: 0.12,
  MAX_SPLIT_TOOTH_RATIO: 0.48,
  FORK_MARKER_RADIUS_MULTIPLIER: 1.35,
} as const;
