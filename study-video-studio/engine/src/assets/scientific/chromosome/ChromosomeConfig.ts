import { C } from "../../../theme";

export type ChromosomeState =
  | "idle"
  | "highlighted"
  | "rotating"
  | "unwinding"
  | "separating";

export type ChromosomeProps = {
  width?: number;
  height?: number;
  state?: ChromosomeState;
  progress?: number;
  draw?: number;
  spin?: number;
  color?: string;
  basePairCount?: number;
  opacity?: number;
};

export type ChromosomeMorph = {
  emphasis: number;
  rotationTurns: number;
  armSpread: number;
  sisterSeparation: number;
  reveal: number;
};

export const chromosomeDefaults = {
  width: 900,
  height: 700,
  state: "idle" as ChromosomeState,
  progress: 0,
  draw: 1,
  spin: 0,
  color: C.blue,
  basePairCount: 48,
  opacity: 1,
};

export const clampChromosomeUnit = (amount: number): number =>
  Math.max(0, Math.min(1, amount));

export function resolveChromosomeMorph(
  state: ChromosomeState = "idle",
  progress = 0,
  draw = 1,
  spin = 0,
): ChromosomeMorph {
  const amount = clampChromosomeUnit(progress);

  const morph: ChromosomeMorph = {
    emphasis: 0,
    rotationTurns: spin,
    armSpread: 0,
    sisterSeparation: 0,
    reveal: clampChromosomeUnit(draw),
  };

  switch (state) {
    case "highlighted":
      morph.emphasis = amount;
      break;
    case "rotating":
      morph.rotationTurns += amount;
      break;
    case "unwinding":
      morph.armSpread = amount * 0.72;
      break;
    case "separating":
      morph.sisterSeparation = amount * 0.32;
      break;
    case "idle":
    default:
      break;
  }

  return morph;
}
