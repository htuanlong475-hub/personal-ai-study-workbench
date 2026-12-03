import { C } from "../../../theme";

export type NucleosomeState = "idle" | "highlighted" | "rotating" | "unwinding" | "separating";

export type NucleosomeProps = {
  width?: number;
  height?: number;
  state?: NucleosomeState;
  progress?: number;
  draw?: number;
  spin?: number;
  color?: string;
  basePairCount?: number;
  opacity?: number;
};

export type NucleosomeMorph = {
  turns: number;
  radiusScale: number;
  strandSeparation: number;
  phaseRadians: number;
  dnaEmphasis: number;
  coreEmphasis: number;
  reveal: number;
};

export const nucleosomeDefaults = {
  width: 900,
  height: 700,
  state: "idle" as NucleosomeState,
  progress: 0,
  draw: 1,
  spin: 0,
  color: C.blue,
  basePairCount: 54,
  opacity: 1,
  turns: 1.65,
};

export const clampUnit = (amount: number): number => Math.max(0, Math.min(1, amount));

export function resolveNucleosomeMorph(
  state: NucleosomeState = "idle",
  progress = 0,
  draw = 1,
  spin = 0,
): NucleosomeMorph {
  const amount = clampUnit(progress);
  const morph: NucleosomeMorph = {
    turns: nucleosomeDefaults.turns,
    radiusScale: 1,
    strandSeparation: 0,
    phaseRadians: spin * Math.PI * 2,
    dnaEmphasis: 0,
    coreEmphasis: 0,
    reveal: clampUnit(draw),
  };

  switch (state) {
    case "highlighted":
      morph.dnaEmphasis = amount;
      morph.coreEmphasis = amount;
      break;
    case "rotating":
      morph.phaseRadians += amount * Math.PI * 2;
      break;
    case "unwinding":
      morph.turns = nucleosomeDefaults.turns * (1 - amount * 0.88);
      morph.radiusScale = 1 + amount * 0.42;
      break;
    case "separating":
      // 24 太轻：900×700 画布里两条链几乎重合；56 才看得出「分开」。
      morph.strandSeparation = amount * 56;
      break;
    case "idle":
    default:
      break;
  }
  return morph;
}
