/**
 * Study Video Studio · Math & Dynamics Pack (Dark 3Blue1Brown Aesthetic)
 */
export const MATH_C = {
  bg: '#0B0E14',
  bgVoid: '#070A0F',
  bgCenter: '#131B2E',
  surface: 'rgba(18, 26, 42, 0.84)',
  surfaceSolid: '#121A2A',
  border: 'rgba(148, 163, 184, 0.22)',
  hairline: 'rgba(148, 163, 184, 0.14)',
  gridMinor: 'rgba(56, 189, 248, 0.09)',
  gridMajor: 'rgba(56, 189, 248, 0.22)',
  axis: 'rgba(226, 232, 240, 0.56)',
  text: '#F1F5F9',
  muted: '#94A3B8',
  cyan: '#38BDF8',     // Primary variable / slow state x_s / SPE / vector 1
  amber: '#FBBF24',    // Fast state x_f / key highlight / tangent / learning rate
  coral: '#FB7185',    // Error / TE / outlier / cancellation / unstable point
  emerald: '#34D399',  // Empirical match / stable attractor / posterior
  violet: '#A78BFA',   // Prior / latent / eigenvalue / phase field
  white: '#FFFFFF',
} as const;

export const MATH_FONT = {
  cn: '"Noto Sans SC", "Source Han Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif',
  mono: '"JetBrains Mono", Consolas, "Cascadia Mono", ui-monospace, monospace',
  serif: 'KaTeX_Main, "Times New Roman", Georgia, serif',
} as const;
