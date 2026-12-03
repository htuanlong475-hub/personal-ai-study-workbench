export type RegulatoryProteinState =
  | 'idle'
  | 'highlighted'
  | 'rotating'
  | 'unwinding'
  | 'separating'
  | 'bound'
  | 'released'
  | 'misfolded';

export type ProteinRole =
  | 'writer'
  | 'eraser'
  | 'activator'
  | 'repressor'
  | 'reader'
  | 'factor'
  | 'release-factor';

export type RegulatoryProteinProps = {
  width?: number;
  height?: number;
  state?: RegulatoryProteinState;
  progress?: number;
  draw?: number;
  spin?: number;
  color?: string;
  opacity?: number;
  role?: ProteinRole;
  /** v02 扩展：自定义短标签槽（如 IF1 / IF2 / IF3 / EF-Tu / EF-G / RF1 / RF2） */
  label?: string;
  /** v02 扩展：可选副标（如 GTP / GDP） */
  subLabel?: string;
  /** v03 扩展：C 端分选/滞留四肽标牌（如 KDEL / HDEL / KKXX） */
  tailTag?: string;
  /** v03 扩展：三维表面残基信号斑块高亮（如溶酶体水解酶 M6P 识别信号斑） */
  signalPatch?: boolean | string;
  /** v03 扩展：信号斑块语义色覆盖（默认 C.yellow） */
  signalPatchColor?: string;
};

export const REG_PROTEIN_CONFIG = {
  DEFAULT_WIDTH: 1920,
  DEFAULT_HEIGHT: 1080,
  BODY_W: 260,
  BODY_H: 180,
  RELEASE_LIFT_Y: 42,
  HIGHLIGHT_GLOW_OPACITY: 0.46,
} as const;
