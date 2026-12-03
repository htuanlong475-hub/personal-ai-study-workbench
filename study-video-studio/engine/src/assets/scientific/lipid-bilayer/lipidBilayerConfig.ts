export type LipidBilayerViewMode = 'iconic' | 'cutaway';

export type LipidBilayerDetail = 'molecular' | 'sleek';

export type LipidBilayerState = 'fluid' | 'invaginating' | 'curving';

export interface LipidBilayerOpening {
  /** Relative local x coordinate of the opening center. */
  center: number;
  /** Width of the transmembrane protein opening. */
  width: number;
}

export interface LipidBilayerPort {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export interface LipidBilayerSpec {
  width?: number;
  height?: number;
  viewMode?: LipidBilayerViewMode;
  detail?: LipidBilayerDetail;
  state?: LipidBilayerState;
  progress?: number;
  idlePhase?: number;
  openings?: LipidBilayerOpening[];
  showLabels?: boolean;
  standalone?: boolean;
}

export interface LipidBilayerProps extends LipidBilayerSpec {
  className?: string;
}

export type LipidBilayerBasePortKey =
  | 'extracellularCenter'
  | 'hydrophobicCore'
  | 'cytosolicCenter'
  | 'leftEdge'
  | 'rightEdge';

export type LipidBilayerPortMap = Record<string, LipidBilayerPort> &
  Record<LipidBilayerBasePortKey, LipidBilayerPort>;

export const LIPID_BILAYER_DEFAULTS = {
  width: 520,
  height: 220,
  viewMode: 'cutaway' as LipidBilayerViewMode,
  detail: 'molecular' as LipidBilayerDetail,
  state: 'fluid' as LipidBilayerState,
  progress: 0,
  idlePhase: 0,
  openings: [] as LipidBilayerOpening[],
  showLabels: false,
  standalone: false,
} as const;
