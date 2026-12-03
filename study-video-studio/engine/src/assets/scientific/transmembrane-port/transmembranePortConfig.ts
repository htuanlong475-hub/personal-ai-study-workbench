export type TransmembranePortKind = 'ion-channel' | 'carrier' | 'sec61';

export type TransmembranePortViewMode = 'iconic' | 'cutaway';

export type TransmembranePortState = 'closed' | 'open' | 'transitioning';

export type TransmembranePortPortName =
  | 'extracellularMouth'
  | 'bindingPocket'
  | 'cytosolicMouth'
  | 'lateralGate'
  | 'ribosomeSeat';

export interface TransmembranePortPort {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export type TransmembranePortPortMap = Record<
  TransmembranePortPortName,
  TransmembranePortPort
>;

export interface TransmembranePortSpec {
  kind?: TransmembranePortKind;
  width?: number;
  height?: number;
  viewMode?: TransmembranePortViewMode;
  state?: TransmembranePortState;
  /** Normalized conformational progress in [0, 1]. */
  progress?: number;
  /** Cyclic idle micro-breathing phase in [0, 1]. */
  idlePhase?: number;
  showLabels?: boolean;
  standalone?: boolean;
}

export interface TransmembranePortProps extends TransmembranePortSpec {
  className?: string;
}

/** Reference half-height of the LipidBilayer membrane belt (y = -48..+48). */
export const TRANSMEMBRANE_PORT_MEMBRANE_HALF_H = 48;

/** Reference transmembrane span half-height (y = -82..+82). */
export const TRANSMEMBRANE_PORT_PROTEIN_HALF_H = 82;

export const TRANSMEMBRANE_PORT_DEFAULTS = {
  kind: 'ion-channel' as TransmembranePortKind,
  width: 260,
  height: 240,
  viewMode: 'cutaway' as TransmembranePortViewMode,
  state: 'open' as TransmembranePortState,
  progress: 0.5,
  idlePhase: 0,
  showLabels: false,
  standalone: false,
} as const;
