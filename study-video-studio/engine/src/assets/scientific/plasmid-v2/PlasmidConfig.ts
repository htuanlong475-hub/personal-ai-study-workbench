import { C } from "../../../theme";

export type PlasmidState =
  | "idle"
  | "highlighted"
  | "rotating"
  | "unwinding"
  | "separating";

export type PlasmidProps = {
  width?: number;
  height?: number;
  state?: PlasmidState;
  progress?: number;
  draw?: number;
  spin?: number;
  color?: string;
  opacity?: number;
};

export type PlasmidMorph = {
  emphasis: number;
  rotationTurns: number;
  helixAmount: number;
  strandSeparation: number;
  reveal: number;
};

export const plasmidDefaults = {
  width: 760,
  height: 760,
  state: "idle" as PlasmidState,
  progress: 0,
  draw: 1,
  spin: 0,
  color: C.blue,
  opacity: 1,
};

const clampUnit = (amount: number): number =>
  Math.max(0, Math.min(1, amount));

export function resolvePlasmidMorph(
  state: PlasmidState = "idle",
  progress = 0,
  draw = 1,
  spin = 0,
): PlasmidMorph {
  const amount = clampUnit(progress);
  const morph: PlasmidMorph = {
    emphasis: 0,
    rotationTurns: spin,
    helixAmount: 1,
    strandSeparation: 0,
    reveal: clampUnit(draw),
  };

  switch (state) {
    case "highlighted":
      morph.emphasis = amount;
      break;
    case "rotating":
      morph.rotationTurns += amount;
      break;
    case "unwinding":
      morph.helixAmount = 1 - amount;
      break;
    case "separating":
      morph.strandSeparation = amount;
      break;
    case "idle":
    default:
      break;
  }

  return morph;
}
